export function exportCanvasPNG(canvasEl, filename = 'habitatx-3d.png') {
  if (!canvasEl) {
    throw new Error('3D viewport canvas is not ready for image export.');
  }
  const dataUrl = canvasEl.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
  return dataUrl;
}

export async function exportObjectToGLTF(
  object3D,
  { binary = true, filename = 'habitatx-model.glb' } = {}
) {
  if (!object3D) {
    throw new Error('3D scene object is not ready for export.');
  }
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object3D,
      (result) => {
        const blob =
          result instanceof ArrayBuffer
            ? new Blob([result], { type: 'model/gltf-binary' })
            : new Blob([JSON.stringify(result, null, 2)], { type: 'model/gltf+json' });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        resolve({ size: blob.size, filename });
      },
      (err) => reject(err || new Error('GLTF export failed')),
      { binary }
    );
  });
}
