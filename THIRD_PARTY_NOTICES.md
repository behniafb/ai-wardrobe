# Bundled local photo processing

Background removal is optional and runs on the device. It adds these reviewed
assets without replacing the existing Java/WebView application architecture:

| Component | Source and version | License |
|---|---|---|
| ONNX Runtime Web, WASM-only JavaScript/runtime | [`onnxruntime-web` 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) | MIT; [license](app/src/main/assets/vendor/ORT-LICENSE), [third-party notices](app/src/main/assets/vendor/ORT-ThirdPartyNotices.txt) |
| U2NETp lightweight foreground segmentation model | [rembg distribution](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx), [upstream U-2-Net](https://github.com/xuebinqin/U-2-Net) | [Apache 2.0](app/src/main/assets/vendor/U2NET-LICENSE) |

The upstream preprocessing convention was checked against
[`U2netpSession`](https://github.com/danielgatis/rembg/blob/main/rembg/sessions/u2netp.py).
The application implementation resizes to 320 × 320, performs channel
normalization, normalizes the foreground mask and retains the source photo.
It does not include rembg's Python application or a cloud removal service.

The NPM tarball was checked against the registry's SHA512 integrity value.
The model was checked against rembg's published MD5 and pinned with SHA256.
The exact Microsoft MIT license and third-party notices came from the official
same-version [NuGet distribution](https://www.nuget.org/packages/Microsoft.ML.OnnxRuntime/1.31.1);
the notices also cover upstream platforms beyond this bundled WASM runtime.
License texts use LF line endings. Runtime and model bytes are unmodified.
Sources, versions and hashes are in
[PROVENANCE.json](app/src/main/assets/vendor/PROVENANCE.json).
`python tests/vendor_integrity_test.py` verifies all seven bundled files.

These third-party licenses apply to their respective components. They do not
select a license for the owner's application.
