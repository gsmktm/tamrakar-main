import { useRef, useState } from "react";
import { IMAGE_UPLOAD_ACCEPT, uploadImage, validateImageFile } from "@/lib/imageUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

type Props = {
  value: string[];
  onChange: (urls: string[]) => void;
  folder?: string;
  disabled?: boolean;
  onPendingChange?: (pending: boolean) => void;
};

export function ImageUploader({ value, onChange, folder = "marketplace", disabled, onPendingChange }: Props) {
  const [pending, setPending] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null, input: HTMLInputElement) => {
    if (!files || files.length === 0) return;
    setPending(true);
    onPendingChange?.(true);
    const urls: string[] = [...value];
    try {
      Array.from(files).forEach(validateImageFile);
      for (const file of Array.from(files)) urls.push(await uploadImage(file, folder));
      onChange(urls);
      toast.success(files.length === 1 ? "Image uploaded" : "Images uploaded");
    } catch (error: unknown) {
      // Keep successful uploads if a later file fails, so they can be saved or removed.
      if (urls.length > value.length) onChange(urls);
      toast.error("Image upload failed", {
        description: getErrorMessage(error),
      });
    } finally {
      input.value = "";
      setPending(false);
      onPendingChange?.(false);
    }
  };

  const removeImage = (url: string) => {
    onChange(value.filter((current) => current !== url));
  };

  const addImageUrl = () => {
    const candidate = urlInput.trim();
    if (!candidate) return;
    try {
      const parsed = new URL(candidate);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch {
      toast.error("Enter a valid HTTP or HTTPS image URL");
      return;
    }
    if (!value.includes(candidate)) onChange([...value, candidate]);
    setUrlInput("");
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_UPLOAD_ACCEPT}
          aria-label="Upload gallery images"
          multiple
          onChange={(event) => handleFiles(event.target.files, event.currentTarget)}
          disabled={disabled || pending}
          className="sr-only"
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled || pending}
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="mr-2 h-4 w-4" />
          {pending ? "Uploading…" : "Upload images"}
        </Button>
        <span className="text-xs text-muted-foreground">JPG, PNG or WebP · up to 5MB each</span>
      </div>
      <div className="flex gap-2">
        <Input
          value={urlInput}
          onChange={(event) => setUrlInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addImageUrl();
            }
          }}
          placeholder="Paste GSMArena or another image URL"
          disabled={disabled || pending}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={addImageUrl}
          disabled={disabled || pending || !urlInput.trim()}
        >
          Add URL
        </Button>
      </div>
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((url, i) => (
            <div key={`${url}-${i}`} className="relative aspect-square overflow-hidden rounded border">
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute right-1 top-1 z-10 h-7 w-7"
                onClick={() => removeImage(url)}
                disabled={disabled || pending}
                aria-label={`Remove uploaded image ${i + 1}`}
              >
                <X className="h-4 w-4" />
              </Button>
              <img src={url} alt={`Uploaded ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
