// One desktop default, one high-quality photo mode and an explicit fallback for software WebGL.
export const qualityChoices = { auto: '自动', cinema: '精细', smooth: '流畅' };
export const qualityKey = 'valley.island.quality';
export function selectedQuality() {
  try {
    const value = localStorage.getItem(qualityKey);
    if (Object.hasOwn(qualityChoices, value)) return value;
  } catch {}
  return 'auto';
}
export function softwareGL(gl) {
  const extension = gl.getExtension('WEBGL_debug_renderer_info');
  if (!extension) return false;
  return /swiftshader|llvmpipe|software rasterizer|softpipe/i.test(
    gl.getParameter(extension.UNMASKED_RENDERER_WEBGL),
  );
}
export function resolveQuality(value, software) {
  if (value === 'cinema')
    return { value, shadow: true, finish: true, ratio: 2, pixels: 4147200, samples: 4 };
  if (value === 'smooth' || software)
    return {
      value: 'smooth',
      shadow: false,
      finish: false,
      ratio: software ? 0.82 : 1.25,
      pixels: software ? 438000 : 1600000,
      samples: 0,
    };
  return { value: 'auto', shadow: true, finish: true, ratio: 1.65, pixels: 2580000, samples: 2 };
}
export function rememberQuality(value) {
  if (!(value in qualityChoices)) return;
  try {
    localStorage.setItem(qualityKey, value);
  } catch {}
}
