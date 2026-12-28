import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  ImagePlus,
  Loader2,
  Send,
  Save,
  X,
  Clock,
} from 'lucide-react';
import { categoryService, postService } from '@/services/endpoints';
import type { Category } from '@/types';
import { TipTapEditor } from '@/components/editor/TipTapEditor';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getApiErrorMessage,
  resolveImageUrl,
  sanitizeHtmlForDisplay,
} from '@/utils/helpers';
import { toast } from 'sonner';

function estimateReadingTime(html: string): number {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text ? text.split(' ').length : 0;
  return Math.max(1, Math.ceil(words / 225));
}

export function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState<'draft' | 'published' | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [currentStatus, setCurrentStatus] = useState<'draft' | 'published'>('draft');
  const [editorReady, setEditorReady] = useState(!isEditMode);

  useEffect(() => {
    categoryService
      .getAll()
      .then((cats) => {
        setCategories(cats);
        if (!isEditMode && cats.length > 0) {
          setCategoryId((prev) => prev || cats[0]._id);
        }
      })
      .catch(() => toast.error('Could not load categories.'));
  }, [isEditMode]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    postService
      .getById(id)
      .then((post) => {
        setTitle(post.title);
        setExcerpt(post.excerpt || '');
        setContent(post.content || '');
        setCoverImage(post.coverImage || '');
        setCategoryId(post.category?._id || '');
        setTags(post.tags || []);
        setCurrentStatus(post.status);
        setEditorReady(true);
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err, 'Could not load article for editing.'));
        navigate('/dashboard/posts');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await postService.uploadImage(file);
      setCoverImage(res.url);
      toast.success('Cover image uploaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Cover upload failed.'));
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const cleaned = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    if (tags.length >= 8) {
      toast.error('You can add up to 8 tags.');
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
  };

  const handleSave = async (status: 'draft' | 'published') => {
    if (title.trim().length < 3) {
      toast.error('Please enter a title (at least 3 characters).');
      return;
    }
    const stripped = content.replace(/<[^>]+>/g, '').trim();
    if (stripped.length < 10) {
      toast.error('Please write at least a short paragraph before saving.');
      return;
    }
    if (!categoryId) {
      toast.error('Please select a category.');
      return;
    }

    setSaving(status);
    try {
      const payload = {
        title: title.trim(),
        excerpt: excerpt.trim(),
        content,
        coverImage: coverImage.trim(),
        category: categoryId,
        tags,
        status,
      };
      const res = isEditMode && id
        ? await postService.update(id, payload)
        : await postService.create(payload);

      setCurrentStatus(res.post.status);
      toast.success(res.message);
      if (status === 'published') {
        navigate(`/posts/${res.post.slug}`);
      } else {
        navigate('/dashboard/drafts');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  const readMins = estimateReadingTime(content);
  const selectedCategoryName = categories.find((c) => c._id === categoryId)?.name;

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal Distraction-Free Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard/posts"
              className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Logo size="sm" />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground border-l border-border pl-4">
              <Badge variant={currentStatus === 'published' ? 'success' : 'secondary'}>
                {currentStatus === 'published' ? 'Published' : 'Draft'}
              </Badge>
              <Clock className="h-3.5 w-3.5 ml-1" />
              {readMins} min read
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPreviewOpen(true)}
              className="gap-1.5"
            >
              <Eye className="h-4 w-4" />
              <span className="hidden sm:inline">Preview</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={saving !== null}
              onClick={() => handleSave('draft')}
              className="gap-1.5"
            >
              <Save className="h-4 w-4" />
              {saving === 'draft' ? 'Saving...' : 'Save Draft'}
            </Button>
            <Button
              size="sm"
              disabled={saving !== null}
              onClick={() => handleSave('published')}
              className="gap-1.5 rounded-full px-5"
            >
              <Send className="h-3.5 w-3.5" />
              {saving === 'published'
                ? 'Publishing...'
                : isEditMode && currentStatus === 'published'
                  ? 'Update'
                  : 'Publish'}
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-10">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12">
          {/* Writing Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Cover Image */}
            <div className="space-y-2">
              {coverImage ? (
                <div className="relative overflow-hidden rounded-xl border border-border bg-secondary">
                  <img
                    src={resolveImageUrl(coverImage)}
                    alt="Article cover"
                    className="max-h-72 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    className="absolute right-3 top-3 rounded-full bg-background/90 p-1.5 text-foreground shadow hover:bg-background"
                    aria-label="Remove cover image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={uploadingCover}
                    className="gap-2"
                  >
                    {uploadingCover ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4" />
                    )}
                    Add cover image
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    JPG, PNG, WebP or GIF up to 5 MB
                  </span>
                </div>
              )}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </div>

            {/* Title */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Write a compelling headline..."
              className="w-full bg-transparent font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-tight tracking-tight text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />

            {/* TipTap Editor */}
            {editorReady && (
              <TipTapEditor content={content} onChange={setContent} />
            )}
          </div>

          {/* Publishing Metadata Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-border bg-card p-5 space-y-5 lg:sticky lg:top-24">
              <h2 className="font-serif text-lg font-semibold">Story Settings</h2>

              <div className="space-y-1.5">
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  <option value="">Select a category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="excerpt">Short Description</Label>
                <Textarea
                  id="excerpt"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="A concise summary shown on article cards (auto-generated if left blank)."
                  rows={3}
                  maxLength={320}
                />
                <p className="text-[11px] text-muted-foreground text-right">
                  {excerpt.length}/320
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coverUrl">Or paste cover image URL</Label>
                <Input
                  id="coverUrl"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags (press Enter)</Label>
                <Input
                  id="tags"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="e.g. design, react, essays"
                />
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tags.map((t) => (
                      <Badge key={t} variant="secondary" className="gap-1 pr-1.5">
                        #{t}
                        <button
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                          className="hover:text-destructive"
                          aria-label={`Remove ${t}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Article Preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 pt-2">
            {selectedCategoryName && <Badge variant="secondary">{selectedCategoryName}</Badge>}
            <h1 className="font-serif text-3xl font-semibold leading-tight">
              {title || 'Untitled Story'}
            </h1>
            {excerpt && (
              <p className="font-serif text-lg text-muted-foreground">{excerpt}</p>
            )}
            {coverImage && (
              <img
                src={resolveImageUrl(coverImage)}
                alt="Cover preview"
                className="w-full rounded-lg max-h-80 object-cover"
              />
            )}
            <div
              className="prose prose-editorial max-w-none border-t border-border pt-6"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlForDisplay(content || '<p>Nothing written yet.</p>') }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
