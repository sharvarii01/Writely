import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Camera, Loader2 } from 'lucide-react';
import { userService, postService } from '@/services/endpoints';
import { useAuthStore } from '@/store/authStore';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getApiErrorMessage } from '@/utils/helpers';
import { toast } from 'sonner';

interface ProfileForm {
  name: string;
  bio: string;
  profileImage: string;
  website: string;
  twitter: string;
  github: string;
  linkedin: string;
}

export function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<ProfileForm>({
    defaultValues: {
      name: user?.name || '',
      bio: user?.bio || '',
      profileImage: user?.profileImage || '',
      website: user?.socialLinks?.website || '',
      twitter: user?.socialLinks?.twitter || '',
      github: user?.socialLinks?.github || '',
      linkedin: user?.socialLinks?.linkedin || '',
    },
  });

  const avatarPreview = watch('profileImage');

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await postService.uploadImage(file);
      setValue('profileImage', res.url);
      toast.success('Profile photo uploaded. Click Save Changes to apply.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (data: ProfileForm) => {
    try {
      const res = await userService.updateProfile({
        name: data.name,
        bio: data.bio,
        profileImage: data.profileImage,
        socialLinks: {
          website: data.website,
          twitter: data.twitter,
          github: data.github,
          linkedin: data.linkedin,
        },
      });
      setUser(res.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="font-serif text-3xl font-semibold">Profile Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update how readers see you across Writely.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl">Public Profile</CardTitle>
          <CardDescription>@{user?.username} · {user?.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="flex items-center gap-5">
              <UserAvatar src={avatarPreview} name={user?.name} className="h-20 w-20 text-xl" />
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="gap-2"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  Change photo
                </Button>
                <p className="text-xs text-muted-foreground">JPG, PNG, or WebP up to 5 MB.</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" {...register('name', { required: true })} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio">Biography</Label>
              <Textarea
                id="bio"
                rows={3}
                maxLength={320}
                placeholder="Tell readers a bit about what you write..."
                {...register('bio')}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="website">Website</Label>
                <Input id="website" placeholder="https://..." {...register('website')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="twitter">Twitter / X</Label>
                <Input id="twitter" placeholder="https://twitter.com/..." {...register('twitter')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="github">GitHub</Label>
                <Input id="github" placeholder="https://github.com/..." {...register('github')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="linkedin">LinkedIn</Label>
                <Input id="linkedin" placeholder="https://linkedin.com/in/..." {...register('linkedin')} />
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
