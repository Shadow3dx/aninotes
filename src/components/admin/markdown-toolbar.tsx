"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Link2,
  Image,
  ImagePlus,
  Upload,
  Loader2,
  Minus,
  Strikethrough,
  AlignCenter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { uploadPostImage, altFromFilename } from "@/lib/upload-image";
import { cn } from "@/lib/utils";

interface MarkdownToolbarProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onUpdate: (value: string) => void;
}

type InsertAction = {
  label: string;
  icon: React.ElementType;
  prefix: string;
  suffix?: string;
  block?: boolean;
  placeholder?: string;
};

const actions: (InsertAction | "separator" | "image" | "upload-image")[] = [
  { label: "Bold", icon: Bold, prefix: "**", suffix: "**", placeholder: "bold text" },
  { label: "Italic", icon: Italic, prefix: "*", suffix: "*", placeholder: "italic text" },
  { label: "Strikethrough", icon: Strikethrough, prefix: "~~", suffix: "~~", placeholder: "strikethrough" },
  "separator",
  { label: "Heading 2", icon: Heading2, prefix: "## ", block: true, placeholder: "Heading" },
  { label: "Heading 3", icon: Heading3, prefix: "### ", block: true, placeholder: "Heading" },
  "separator",
  { label: "Bullet List", icon: List, prefix: "- ", block: true, placeholder: "List item" },
  { label: "Numbered List", icon: ListOrdered, prefix: "1. ", block: true, placeholder: "List item" },
  { label: "Blockquote", icon: Quote, prefix: "> ", block: true, placeholder: "Quote" },
  "separator",
  { label: "Code", icon: Code, prefix: "`", suffix: "`", placeholder: "code" },
  { label: "Link", icon: Link2, prefix: "[", suffix: "](url)", placeholder: "link text" },
  "image",
  "upload-image",
  "separator",
  { label: "Center", icon: AlignCenter, prefix: '<div style="text-align: center">\n', suffix: "\n</div>", block: true, placeholder: "centered content" },
  { label: "Horizontal Rule", icon: Minus, prefix: "\n---\n", block: true, placeholder: "" },
];

const sizePresets = [
  { label: "Small", value: "25%" },
  { label: "Medium", value: "50%" },
  { label: "Large", value: "75%" },
  { label: "Full", value: "100%" },
];

export function MarkdownToolbar({ textareaRef, onUpdate }: MarkdownToolbarProps) {
  const quickFileInputRef = useRef<HTMLInputElement>(null);
  const popoverFileInputRef = useRef<HTMLInputElement>(null);
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageSize, setImageSize] = useState("100%");
  const [customSize, setCustomSize] = useState("");
  const [imageCenter, setImageCenter] = useState(false);
  const [uploadingQuick, setUploadingQuick] = useState(false);
  const [uploadingPopover, setUploadingPopover] = useState(false);

  function insertMarkdown(action: InsertAction) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.slice(start, end);

    let insertion: string;
    let cursorOffset: number;

    if (action.block) {
      const beforeCursor = text.slice(0, start);
      const needsNewline = beforeCursor.length > 0 && !beforeCursor.endsWith("\n");
      const prefix = (needsNewline ? "\n" : "") + action.prefix;
      const content = selectedText || action.placeholder || "";
      insertion = prefix + content + (action.suffix || "");
      cursorOffset = prefix.length;
    } else {
      const content = selectedText || action.placeholder || "";
      insertion = action.prefix + content + (action.suffix || "");
      cursorOffset = action.prefix.length;
    }

    const newText = text.slice(0, start) + insertion + text.slice(end);
    onUpdate(newText);

    requestAnimationFrame(() => {
      textarea.focus();
      if (selectedText) {
        textarea.selectionStart = start + insertion.length;
        textarea.selectionEnd = start + insertion.length;
      } else {
        const placeholderLen = (action.placeholder || "").length;
        textarea.selectionStart = start + cursorOffset;
        textarea.selectionEnd = start + cursorOffset + placeholderLen;
      }
    });
  }

  function insertImage() {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const url = imageUrl.trim() || "url";
    const alt = imageAlt.trim() || "image";
    const width = customSize.trim() || imageSize;

    const start = textarea.selectionStart;
    const text = textarea.value;

    const beforeCursor = text.slice(0, start);
    const needsNewline = beforeCursor.length > 0 && !beforeCursor.endsWith("\n");
    const prefix = needsNewline ? "\n" : "";

    let imgTag: string;
    if (width === "100%") {
      imgTag = `![${alt}](${url})`;
    } else {
      imgTag = `<img src="${url}" alt="${alt}" width="${width}" />`;
    }

    let insertion: string;
    if (imageCenter) {
      insertion = `${prefix}<div style="text-align: center">\n${imgTag}\n</div>`;
    } else {
      insertion = `${prefix}${imgTag}`;
    }

    const newText = text.slice(0, start) + insertion + text.slice(start);
    onUpdate(newText);

    // Reset form & close
    setImageUrl("");
    setImageAlt("");
    setImageSize("100%");
    setCustomSize("");
    setImageCenter(false);
    setImageOpen(false);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.selectionStart = start + insertion.length;
      textarea.selectionEnd = start + insertion.length;
    });
  }

  async function handleQuickGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingQuick(true);
    try {
      const { url } = await uploadPostImage(file);
      const alt = altFromFilename(file.name);
      const textarea = textareaRef.current;

      if (textarea) {
        const start = textarea.selectionStart;
        const text = textarea.value;
        const beforeCursor = text.slice(0, start);
        const needsNewline = beforeCursor.length > 0 && !beforeCursor.endsWith("\n");
        const prefix = needsNewline ? "\n" : "";
        const insertion = `${prefix}![${alt}](${url})`;
        const newText = text.slice(0, start) + insertion + text.slice(start);
        onUpdate(newText);

        requestAnimationFrame(() => {
          textarea.focus();
          textarea.selectionStart = start + insertion.length;
          textarea.selectionEnd = start + insertion.length;
        });
      }

      toast.success("Image uploaded and inserted!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploadingQuick(false);
    }
  }

  async function handlePopoverGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingPopover(true);
    try {
      const { url } = await uploadPostImage(file);
      setImageUrl(url);
      if (!imageAlt.trim()) {
        setImageAlt(altFromFilename(file.name));
      }
      toast.success("Image uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploadingPopover(false);
    }
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex flex-wrap items-center gap-0.5 rounded-t-lg border border-b-0 bg-muted/50 p-1.5">
        {actions.map((action, i) => {
          if (action === "separator") {
            return <Separator key={i} orientation="vertical" className="mx-1 h-6" />;
          }

          if (action === "image") {
            return (
              <Popover key="image" open={imageOpen} onOpenChange={setImageOpen}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                      >
                        <Image className="h-3.5 w-3.5" />
                      </Button>
                    </PopoverTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    Image
                  </TooltipContent>
                </Tooltip>
                <PopoverContent className="w-[min(20rem,calc(100vw-2rem))]" align="start">
                  <div className="space-y-3">
                    <p className="text-sm font-medium">Insert Image</p>

                    <input
                      ref={popoverFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePopoverGalleryUpload}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingPopover}
                      onClick={() => popoverFileInputRef.current?.click()}
                      className="w-full"
                    >
                      {uploadingPopover ? (
                        <>
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-3.5 w-3.5" />
                          Upload from Gallery
                        </>
                      )}
                    </Button>

                    {imageUrl.trim() && (
                      <div className="relative aspect-video overflow-hidden rounded-md border bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imageUrl}
                          alt={imageAlt || "Preview"}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="img-url" className="text-xs">Image URL</Label>
                      <Input
                        id="img-url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="h-8 text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="img-alt" className="text-xs">Alt Text</Label>
                      <Input
                        id="img-alt"
                        value={imageAlt}
                        onChange={(e) => setImageAlt(e.target.value)}
                        placeholder="Description of image"
                        className="h-8 text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Size</Label>
                      <div className="flex gap-1.5">
                        {sizePresets.map((preset) => (
                          <Button
                            key={preset.value}
                            type="button"
                            variant={imageSize === preset.value && !customSize ? "default" : "outline"}
                            size="sm"
                            className={cn("h-7 flex-1 text-xs", imageSize === preset.value && !customSize && "ring-1 ring-primary")}
                            onClick={() => {
                              setImageSize(preset.value);
                              setCustomSize("");
                            }}
                          >
                            {preset.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="img-custom" className="text-xs">Custom Width</Label>
                      <Input
                        id="img-custom"
                        value={customSize}
                        onChange={(e) => setCustomSize(e.target.value)}
                        placeholder="e.g. 300px or 60%"
                        className="h-8 text-sm"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={imageCenter}
                        onChange={(e) => setImageCenter(e.target.checked)}
                        className="accent-primary"
                      />
                      Center image
                    </label>

                    <Button
                      type="button"
                      size="sm"
                      className="w-full"
                      onClick={insertImage}
                    >
                      Insert Image
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            );
          }

          if (action === "upload-image") {
            return (
              <Tooltip key="upload-image">
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={uploadingQuick}
                    aria-label="Upload photo from gallery"
                    onClick={() => quickFileInputRef.current?.click()}
                  >
                    {uploadingQuick ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Upload photo from gallery
                </TooltipContent>
              </Tooltip>
            );
          }

          return (
            <Tooltip key={action.label}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => insertMarkdown(action)}
                >
                  <action.icon className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                {action.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
      <input
        ref={quickFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleQuickGalleryUpload}
      />
    </TooltipProvider>
  );
}
