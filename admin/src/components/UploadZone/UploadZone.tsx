import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { ApiError, uploadPhotos } from "../../api";
import type { AdminItem, UploadResult } from "../../types";
import "./UploadZone.css";

const MAX_FILE = 50 * 1024 * 1024;
const MAX_BATCH = 500 * 1024 * 1024;
/** Cloudflare refuses a request body over 100 MB (413), so a batch goes up in parts. */
const MAX_REQUEST = 90 * 1024 * 1024;

/** Splits the files, in order, into requests of at most MAX_REQUEST bytes. */
function splitIntoRequests(files: File[]): File[][] {
  const parts: File[][] = [];
  let size = 0;
  for (const f of files) {
    const last = parts[parts.length - 1];
    if (last && size + f.size <= MAX_REQUEST) {
      last.push(f);
      size += f.size;
    } else {
      parts.push([f]);
      size = f.size;
    }
  }
  return parts;
}

function errorText(e: unknown): string {
  if (!(e instanceof ApiError)) return String(e);
  return e.status === 0 ? e.message : `${e.message} (${e.status})`;
}

type Phase =
  | { kind: "idle" }
  | { kind: "uploading"; loaded: number; total: number; count: number }
  /** the bytes are up; the server checks, stores and thumbnails the files */
  | { kind: "processing"; count: number }
  | { kind: "done"; result: UploadResult }
  /** `result`: what earlier parts of the batch already stored */
  | { kind: "failed"; message: string; result?: UploadResult };

/**
 * Multi-file upload to `POST /api/albums/:id/photos` (multipart `files[]`), in
 * as many requests as Cloudflare's body limit needs, one after the other:
 * file picker plus drop zone, a progress bar from XMLHttpRequest, then the
 * per-file outcome (created / rejected). Files over the contract's limits are
 * refused before sending.
 */
export function UploadZone({
  albumId,
  onUploaded,
}: {
  albumId: number;
  /** Called once with the created photos (may be empty). */
  onUploaded: (created: AdminItem[]) => void;
}): ReactNode {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<(() => void) | null>(null);

  async function start(list: FileList | File[]): Promise<void> {
    const files = Array.from(list);
    if (files.length === 0) return;
    const tooBig = files.filter((f) => f.size > MAX_FILE);
    const total = files.reduce((n, f) => n + f.size, 0);
    if (tooBig.length > 0) {
      setPhase({
        kind: "failed",
        message: `Over 50 MB: ${tooBig.map((f) => f.name).join(", ")}`,
      });
      return;
    }
    if (total > MAX_BATCH) {
      setPhase({ kind: "failed", message: "The batch is over 500 MB." });
      return;
    }
    setPhase({ kind: "uploading", loaded: 0, total, count: files.length });
    const result: UploadResult = { created: [], rejected: [] };
    let sent = 0; // bytes of the parts already stored
    let handled = 0; // files of the parts already stored
    try {
      for (const part of splitIntoRequests(files)) {
        const partSize = part.reduce((n, f) => n + f.size, 0);
        const before = sent;
        const isLast = handled + part.length === files.length;
        const { promise, abort } = uploadPhotos(albumId, part, (loaded, t) =>
          setPhase(
            isLast && loaded >= t
              ? { kind: "processing", count: files.length }
              : {
                  kind: "uploading",
                  // t includes the multipart overhead: scale to file bytes
                  loaded: before + (t > 0 ? (partSize * loaded) / t : 0),
                  total,
                  count: files.length,
                }
          )
        );
        abortRef.current = abort;
        const r = await promise;
        result.created.push(...r.created);
        result.rejected.push(...r.rejected);
        sent += partSize;
        handled += part.length;
      }
      setPhase({ kind: "done", result });
      onUploaded(result.created);
    } catch (e: unknown) {
      const left = files.slice(handled);
      setPhase(
        handled === 0
          ? { kind: "failed", message: errorText(e) }
          : {
              kind: "failed",
              message: `${errorText(e)}. ${handled} of ${files.length} files went through; not uploaded: ${left.map((f) => f.name).join(", ")}`,
              result,
            }
      );
      if (result.created.length > 0) onUploaded(result.created);
    } finally {
      abortRef.current = null;
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(ev: DragEvent<HTMLDivElement>): void {
    ev.preventDefault();
    setDragOver(false);
    if (phase.kind === "uploading" || phase.kind === "processing") return;
    void start(ev.dataTransfer.files);
  }

  const uploading = phase.kind === "uploading" || phase.kind === "processing";
  const percent =
    phase.kind === "uploading" && phase.total > 0
      ? Math.round((phase.loaded / phase.total) * 100)
      : 0;

  return (
    <section className="upload-zone-wrap" aria-label="Upload photos">
      <div
        className={`upload-zone${dragOver ? " is-over" : ""}${uploading ? " is-busy" : ""}`}
        onDragOver={(ev) => {
          ev.preventDefault();
          if (!uploading) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <label htmlFor={`upload-${albumId}`} className="upload-zone-label">
          Drop images here or choose files
        </label>
        <input
          ref={inputRef}
          id={`upload-${albumId}`}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/gif,image/webp,image/heic,.heic"
          disabled={uploading}
          onChange={(ev) => {
            if (ev.target.files) void start(ev.target.files);
          }}
        />
        <p className="muted upload-zone-hint">
          JPEG, PNG, GIF, WebP or HEIC (converted to JPEG). 50 MB per file, 500
          MB per batch. GPS tags are removed.
        </p>
      </div>

      {phase.kind === "uploading" && (
        <div className="upload-progress" role="status">
          <progress value={phase.loaded} max={phase.total || 1} />
          <span>
            Uploading {phase.count} file{phase.count === 1 ? "" : "s"}…{" "}
            {percent}%
          </span>
          <button
            type="button"
            onClick={() => abortRef.current?.()}
            className="danger"
          >
            Cancel
          </button>
        </div>
      )}

      {phase.kind === "processing" && (
        <div className="upload-progress" role="status">
          <progress />
          <span>
            Uploaded. Checking and storing {phase.count} file
            {phase.count === 1 ? "" : "s"} on the server (format check, GPS
            removed, HEIC converted, thumbnails)… large files take a while.
          </span>
        </div>
      )}
      {phase.kind === "failed" && (
        <p className="error" role="alert">
          Upload failed: {phase.message}
        </p>
      )}
      {phase.kind === "failed" && phase.result && (
        <ul className="upload-result-list">
          {phase.result.rejected.map((r, i) => (
            <li key={`f-${i}`} className="upload-result-rejected">
              {r.name}: {r.reason}
            </li>
          ))}
        </ul>
      )}

      {phase.kind === "done" && (
        <div className="upload-result" role="status">
          <p>
            {`${phase.result.created.length} added${
              phase.result.rejected.length > 0
                ? `, ${phase.result.rejected.length} rejected`
                : ""
            }.`}
          </p>
          <p className="muted">
            The public site shows them one to two minutes after the last change
            to this album (the badge in the header says when).
          </p>
          <ul className="upload-result-list">
            {phase.result.created.map((c) => (
              <li key={`c-${c.id}`} className="upload-result-ok">
                {c.title ?? `#${c.id}`}
              </li>
            ))}
            {phase.result.rejected.map((r, i) => (
              <li key={`r-${i}`} className="upload-result-rejected">
                {r.name}: {r.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
