# GPU execution and proposed five-unit pilot

The WSL CLI at ~/.local/bin/colab reported 0.8.1. Cloud SDK reported 596.0.0. Both isolated ADC queries succeeded. Balance was 195.90 units with 0.00 units/hour, zero assignments and no sessions. No new browser consent was required. The wrapper pins CLOUDSDK_CONFIG to ~/.config/gcloud-colab and removes any inherited GOOGLE_APPLICATION_CREDENTIALS override from the child process.

No allocation, remote upload, remote render, remote bake or paid work was performed. Windows browser graphics are separate from Cycles. The local Blender worker used bpy 4.5.3 on CPython 3.11 and CPU PREVIEW. All 15 PNG hashes matched their sidecars. The reception GLB was byte-identical to the installed screen. The 512 px diffuse and ambient occlusion passes are diagnostic front-strip atlases. Their UVs are created after GLB export. Neither atlas is a live whole-room lightmap. The desk is a separate local asset.

## Operator sequence after explicit approval only

Use a supervised T4 session. Start only if the price is known. Allocate four units for the job and reserve one for shutdown. At R units/hour the working window is 240/R minutes from allocation. Stop sooner if the balance falls by four units, usage rises unexpectedly, the device is unavailable or evidence is missing. Keep a second terminal ready for shutdown. The approval variable is an interlock, not a billing cap. A process timeout does not stop a VM. Do not run unattended.

1. Run `npm run colab:check`. Confirm no conflicting assignments and record the starting balance.
2. Only after approval, use `CLOUDSDK_CONFIG="$HOME/.config/gcloud-colab" colab --auth adc start -s ab-studio-pilot --gpu T4`. Check `npm run colab:usage` immediately. Set `export AB_COLAB_APPROVAL=five-units` only for the approved session.
3. Run `npm run colab:gpu-test`, then `npm run colab:upload`. Only the worker and four GLBs enter source.zip. No repository or credentials go in the archive.
4. Run `npm run colab:render`, inspect usage, then `npm run colab:bake` if time remains. PREVIEW forbids CPU fallback on the CLI path. The kernel samples the worker PID every half second. The Blender job has a 900-second idle timeout. Require CUDA or OPTIX sidecars and matching worker memory observations. Memory allocation alone does not prove execution.
5. Run `npm run colab:download` while connected. Always run `npm run colab:stop` even on failure, then `unset AB_COLAB_APPROVAL` and `npm run colab:check`. Record the final balance and zero active assignments.
6. Review .asset-cache/p2/colab/diagnostics.zip, verify hashes and inspect images. Use `npm run colab:import` only after review. Existing different geometry is protected. Follow the revision rules in tools/studio-production/README.md.

If isolated ADC expires, use the CLI-documented sign-in locally and keep the response private.

```sh
CLOUDSDK_CONFIG="$HOME/.config/gcloud-colab" gcloud auth application-default login --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory
npm run colab:check
```
