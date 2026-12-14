// In-memory authoritative rooms. The only messages containing a seat token
// are direct session replies. A seat is bound to one transport at a time.
import { randomBytes, randomInt } from 'node:crypto';
import { ParkGame, GOAL_OPTIONS, goalFloor } from '../jurassic/game.js';
import { ORDER } from '../jurassic/park.js';
import { stepDelay } from '../jurassic/dice.js';
import { applyAction, viewFor } from './rules.mjs';

const DEFAULTS = { count: 2, ai: 0, rounds: 30, difficulty: 'normal', startMoney: 4800, goal: 0, randomStart: false };
const GRACE = 60_000, RETAIN = 2 * 60 * 60_000;
const automated = new Set(['moving', 'rice', 'departure']);
const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
const hasSeat = member => member?.human && !member.left;
const online = member => !!member?.peer;

class Refusal extends Error {
  constructor(message, fatal = false) {
    super(message);
    this.fatal = fatal;
  }
}
function requireThat(condition, message, fatal) {
  if (!condition) throw new Refusal(message, fatal);
}
function checkName(value, members, except) {
  const name = typeof value === 'string' ? value.trim() : '';
  requireThat(name && [...name].length <= 12 && !/[<>&"'\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(name)
    && /[^\s\p{Cf}]/u.test(name), '请输入 1 至 12 个字符的昵称，请勿使用特殊符号。');
  requireThat(!members.some(m => m !== except && m?.human && m.name === name), '昵称已被使用，请换一个名字。');
  return name;
}
function settingsFor(current, change, humans) {
  requireThat(isObject(change) && Object.keys(change).every(k => Object.hasOwn(DEFAULTS, k)), '无效的房间设置。');
  const s = { ...current, ...change };
  requireThat([3600, 4800, 6400, 8000].includes(s.startMoney), '请选择有效的起始现金。');
  if (!Object.hasOwn(change, 'goal') && s.goal < goalFloor(s.startMoney)) s.goal = 0;
  requireThat(Number.isInteger(s.count) && s.count >= 2 && s.count <= 6 &&
    Number.isInteger(s.ai) && s.ai >= 0 && s.ai + humans <= s.count, '请为所有玩家预留席位。');
  requireThat([10, 20, 30, 50].includes(s.rounds) && ['easy', 'normal', 'hard'].includes(s.difficulty) &&
    typeof s.randomStart === 'boolean' &&
    (s.goal === 0 || (GOAL_OPTIONS.includes(s.goal) && s.goal >= goalFloor(s.startMoney))), '请检查轮数、难度、现金和目标。');
  return s;
}

function availableCharacter(members) {
  return ORDER.find(id => !members.some(m => m?.character === id));
}
function bot(character, index) {
  return { name: '电脑 ' + (index + 1), human: false, ready: true, character };
}
function publicSeat(member) {
  if (!member) return null;
  const { name, character, human, ready, offlineSince = null } = member;
  return { name, character, human, ready, online: !human || online(member), offlineSince, left: !!member.left };
}

function autoDelay(g) {
  const { phase, moveSteps, excavation } = g.s;
  if (phase === 'moving') return moveSteps === 0 ? 1950 : stepDelay(g.player.human, 0);
  if (phase === 'departure') return 180;
  if (phase === 'cardEffect') return 1750;
  if (phase === 'excavation' && excavation.prize) return 1450;
  return 1100;
}

class Room {
  constructor(directory, code) {
    this.directory = directory;
    this.code = code;
    this.settings = { ...DEFAULTS };
    this.settingsVersion = 0;
    this.members = Array(this.settings.count).fill(null);
    this.host = null;
    this.game = null;
    this.rev = 0;
    this.timer = null;
    this.idleSince = null;
  }

  add(peer, value) {
    requireThat(!this.game, '对局已经开始，无法加入新玩家。');
    const index = this.members.indexOf(null);
    requireThat(index !== -1, '房间已满。');
    const name = checkName(value, this.members);
    const member = {
      name, human: true, ready: false, character: availableCharacter(this.members),
      token: randomBytes(32).toString('base64url'),
    };
    this.members[index] = member;
    this.host ??= member;
    this.connect(peer, member);
  }

  connect(peer, member) {
    if (member.peer) {
      const old = member.peer;
      old.room = old.member = null;
      old.send({ type: 'replaced' });
      old.close();
    }
    peer.room = this;
    peer.member = member;
    member.peer = peer;
    member.offlineSince = null;
    this.idleSince = null;
    this.chooseHost();
    peer.send({ type: 'session', code: this.code, token: member.token });
    this.broadcast(member);
    this.schedule();
  }

  chooseHost(now = Date.now()) {
    if (online(this.host) || (this.host && now - this.host.offlineSince < GRACE)) return;
    this.host = this.members.find(online) || this.host || this.members.find(hasSeat);
  }

  disconnect(peer) {
    const member = peer.member;
    peer.room = peer.member = member.peer = null;
    member.offlineSince = Date.now();
    if (!this.members.some(online)) {
      this.idleSince = member.offlineSince;
      this.cancel();
    } else this.broadcast();
  }

  remove(member, issuer) {
    const seat = this.members.indexOf(member);
    if (member.peer) {
      const peer = member.peer;
      peer.room = peer.member = member.peer = null;
      peer.send({ type: 'left' });
    }
    if (member === this.host) this.host = null;
    this.members[seat] = null;
    if (!this.members.some(hasSeat)) return this.directory.drop(this);
    this.chooseHost();
    if (this.game?.s.phase === 'finished') {
      // Do not rewrite the names or controller types on other players' scoreboards.
      member.left = true;
      member.token = null;
      this.members[seat] = member;
    } else if (this.game) {
      // Keep the exact same character, resources and seat. No new player
      // can inherit this inventory, even if they know the old credentials.
      this.members[seat] = bot(member.character, seat);
      this.settings.ai++;
      this.game.s.players[seat].human = false;
      if (!this.members.some(online)) this.idleSince = Date.now();
      return this.publish(issuer);
    }
    if (!this.members.some(online)) this.idleSince = Date.now();
    this.broadcast(issuer);
  }

  configure(change) {
    const humans = this.members.filter(hasSeat);
    const settings = settingsFor(this.settings, change, humans.length);
    if (Object.keys(DEFAULTS).every(k => settings[k] === this.settings[k])) return;
    // Keep human seat numbers stable whenever possible. Shrinking a room
    // can relocate a person into an empty seat; their token stays with them.
    const next = Array(settings.count).fill(null);
    for (const [i, m] of this.members.entries()) if (m?.human && i < next.length) next[i] = m;
    for (const m of humans) {
      if (!next.includes(m)) next[next.indexOf(null)] = m;
      m.ready = false;
    }
    // Fill from the right as on initial creation. A round or difficulty
    // change must not swap the characters of two existing computers.
    const bots = this.members.filter(m => m && !m.human).reverse();
    for (let i = 0; i < settings.ai; i++) {
      const last = next.lastIndexOf(null);
      next[last] = bot(bots[i]?.character ?? availableCharacter(next), last);
    }
    this.members = next;
    this.settings = settings;
    this.settingsVersion++;
  }

  profile(member, message) {
    const name = message.name === undefined ? member.name : checkName(message.name, this.members, member);
    const character = message.character === undefined ? member.character : message.character;
    requireThat(ORDER.includes(character), '角色不存在。');
    if (name === member.name && character === member.character) return;
    const other = this.members.find(m => m?.character === character);
    requireThat(!other?.human || other === member, '这位旅伴已经有人选择了。');
    if (other) other.character = member.character;
    Object.assign(member, { name, character, ready: false });
  }

  start(issuer) {
    requireThat(this.members.every(m => m && m.ready && (!m.human || online(m))), '请等待所有席位到齐并准备。');
    this.game = ParkGame.start({
      ...this.settings,
      seed: randomInt(0x100000000),
      characters: this.members.map(m => m.character),
      humans: this.members.map(m => m.human),
    });
    this.publish(issuer);
  }

  receive(member, message) {
    const { type } = message;
    if (type === 'leave') return this.remove(member);
    if (type === 'action') {
      requireThat(this.game && this.game.s.phase !== 'finished', '现在不能操作。');
      requireThat(message.rev === this.rev, '局面已经更新，请按最新提示操作。');
      const g = new ParkGame(structuredClone(this.game.s));
      requireThat(applyAction(g, this.members.indexOf(member), message.op), '操作无效，请检查行动顺序和使用条件。');
      this.game = g;
      this.publish(member);
      return;
    }
    if (['settings', 'start', 'replace'].includes(type)) requireThat(member === this.host, '只有房主可以执行该操作。');
    if (type === 'replace') {
      const target = Number.isInteger(message.seat) && this.members[message.seat];
      requireThat(this.game?.s.phase !== 'finished' && hasSeat(target) && !online(target) &&
        Date.now() - target.offlineSince >= GRACE, '仅可移除离线满 60 秒的玩家。');
      return this.remove(target, member);
    }
    requireThat(!this.game, '开始后不能更改房间设置或席位。');
    // Concurrent ready requests refer to the same settings, even if one
    // player has already responded. Only a real settings change invalidates them.
    if (type === 'ready' || type === 'start') {
      requireThat(message.settingsVersion === this.settingsVersion, '房间设置已更新，请确认最新设置后重新准备。');
    }
    if (type === 'start') return this.start(member);
    if (type === 'settings') this.configure(message.settings);
    else if (type === 'ready' && typeof message.ready === 'boolean') member.ready = message.ready;
    else if (type === 'profile') this.profile(member, message);
    else throw new Refusal('无效的房间操作。');
    this.broadcast(member);
  }

  // A publish is exactly one committed game transition, including each
  // automatic step. Presence changes use broadcast without invalidating rev.
  publish(issuer) {
    this.game.s.handoff = null;
    this.rev++;
    this.cancel();
    this.broadcast(issuer);
    this.schedule();
  }

  // A higher revision can come from a different player or the server clock.
  // Match the actual submitter, even if a lobby resize moved their seat.
  broadcast(issuer) {
    const room = {
      code: this.code, host: this.members.indexOf(this.host),
      settings: this.settings, settingsVersion: this.settingsVersion, seats: this.members.map(publicSeat),
    };
    this.members.forEach((member, seat) => {
      if (member?.peer) member.peer.send({
        type: 'state', room, seat, rev: this.rev, ack: member === issuer,
        state: this.game ? viewFor(this.game, seat) : null,
      });
    });
  }

  cancel() {
    clearTimeout(this.timer);
    this.timer = null;
  }

  schedule() {
    const g = this.game;
    if (!g || this.timer || this.idleSince !== null || g.s.phase === 'finished') return;
    const eliminated = !g.player.alive && ['roll', 'end'].includes(g.s.phase);
    if (!eliminated && !automated.has(g.s.phase) && g.actor.human) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        const next = new ParkGame(structuredClone(g.s));
        // Bankruptcy on a loan bill can return to the retired person's roll.
        if (eliminated) next.s.phase = 'end';
        if (!(eliminated ? next.end() : next.aiMove())) throw Error('自动行动没有推进。');
        this.game = next;
        this.publish();
      } catch (error) {
        console.error('自动行动失败', error.message);
        for (const m of this.members) m?.peer?.send({ type: 'error', message: '自动行动中断，请重连后再试。' });
      }
    }, Math.max(1, autoDelay(g) * this.directory.pace));
    this.timer.unref();
  }
}

export class Rooms {
  constructor(pace = 1) {
    this.pace = pace;
    this.rooms = new Map();
  }

  receive(peer, message) {
    try {
      requireThat(isObject(message), '无效的消息。');
      const { type, code } = message;
      if (type === 'ping') return peer.send({ type: 'pong' });
      if (peer.room) return peer.room.receive(peer.member, message);
      if (type === 'create') {
        requireThat(this.rooms.size < 64, '房间已满，请稍后再试。');
        let newCode;
        do newCode = String(randomInt(100000, 1000000)); while (this.rooms.has(newCode));
        const room = new Room(this, newCode);
        room.add(peer, message.name);
        this.rooms.set(newCode, room);
        return;
      }
      const room = this.rooms.get(code);
      if (type === 'resume') {
        const member = room?.members.find(m => hasSeat(m) && m.token === message.token);
        requireThat(member, '房间或席位凭证已失效，请重新加入。', true);
        return room.connect(peer, member);
      }
      if (type === 'join') {
        requireThat(room, '没有找到该房间，请检查房间号。');
        return room.add(peer, message.name);
      }
      throw new Refusal('请先进入房间。');
    } catch (e) {
      if (!(e instanceof Refusal)) console.error('房间操作失败', e.message);
      peer.send({ type: 'error', message: e instanceof Refusal ? e.message : '无法完成本次操作。', fatal: !!e.fatal });
    }
  }

  drop(room) {
    room.cancel();
    this.rooms.delete(room.code);
  }

  sweep(now = Date.now()) {
    for (const room of this.rooms.values()) {
      if (room.idleSince !== null && now - room.idleSince >= RETAIN) this.drop(room);
      else {
        const last = room.host;
        room.chooseHost(now);
        if (last !== room.host) room.broadcast();
      }
    }
  }
}
