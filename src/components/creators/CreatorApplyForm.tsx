import React, { useEffect, useState } from 'react';
import NextLink from 'next/link';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SectionHeading from './SectionHeading';
import { body, heading } from './constants';
import {
  apiErrorMessage,
  CreatorInterest,
  CreatorProfile,
  getMyProfile,
  saveCreatorProfile
} from '@/features/Creators/services/creatorApi';
import { socialUrl } from '@/features/Creators/utils/links';
import { useCustomerSession } from '@/features/Creators/hooks/useCustomerSession';

const INTERESTS: { value: CreatorInterest; label: string }[] = [
  { value: 'barter', label: 'Barter Collaborations' },
  { value: 'affiliate', label: 'Affiliate Marketing' },
  { value: 'goodies', label: 'Product Gifting & Fresh Drops' }
];

const formSchema = z.object({
  name: z.string().min(1, { message: 'This field has to be filled.' }),
  email: z.string().min(1, { message: 'This field has to be filled.' }).email('Enter a valid email.'),
  platform: z.enum(['instagram', 'youtube']),
  handle: z.string().min(1, { message: 'Share your Instagram or YouTube handle.' }),
  followers: z.string().regex(/^\d*$/, { message: 'Numbers only.' }).optional(),
  interests: z.array(z.string()).min(1, { message: 'Pick at least one option.' }),
  message: z.string().max(1000).optional(),
  changeNote: z.string().max(1000).optional()
});

type FormValues = z.infer<typeof formSchema>;

const inputClass =
  'w-full bg-transparent border border-[#231f20]/25 rounded-[14px] px-4 py-3 text-[15px] text-[#231f20] placeholder:text-[#231f20]/40 focus:outline-none focus:border-[#231f20] focus:ring-4 ring-[#fac510]/40 transition-all';

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <label className="block" style={body}>
    <span className="block mb-1.5 text-[13px] font-[700] text-[#231f20]">{label}</span>
    {children}
    {error && <span className="block mt-1 text-[12px] text-[#C70000]">{error}</span>}
  </label>
);

const confettiColors = ['#fac510', '#619269', '#231f20', '#CFE6D2', '#EA8E4F'];

const Confetti = () => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
    {Array.from({ length: 28 }).map((_, i) => {
      const angle = (i / 28) * Math.PI * 2;
      const dist = 90 + (i % 4) * 35;
      return (
        <motion.span
          key={i}
          className="absolute w-2 h-3 rounded-[2px]"
          style={{ backgroundColor: confettiColors[i % confettiColors.length] }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist + 40, opacity: 0, rotate: 360 + i * 20 }}
          transition={{ duration: 1.3, ease: 'easeOut' }}
        />
      );
    })}
  </div>
);

// copy for an application that is already in
const STATUS_COPY: Record<string, { title: string; text: string }> = {
  pending: {
    title: 'Application under review',
    text: "Thanks for applying. We're looking through your profile and will get back to you within a few days."
  },
  approved: {
    title: "You're an Origin creator",
    text: 'Create your links and track your earnings from your creator dashboard.'
  },
  suspended: {
    title: 'Account on hold',
    text: 'Your creator account is paused. Reach out to us if you think this is a mistake.'
  }
};

const StatusCard = ({
  profile,
  justSubmitted,
  onEdit
}: {
  profile: CreatorProfile;
  justSubmitted: boolean;
  onEdit: () => void;
}) => {
  const copy = STATUS_COPY[profile.status];
  return (
    <div className="relative text-center py-8">
      {justSubmitted && <Confetti />}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 12 }}
        className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#619269] flex items-center justify-center"
      >
        <Check className="text-white" size={28} />
      </motion.div>
      <p className="text-[28px] text-[#231f20] font-[500]" style={heading}>
        {justSubmitted ? "You're in the circle!" : copy.title}
      </p>
      <p className="mt-3 text-[15px] text-[#231f20]/70" style={body}>
        {justSubmitted ? "Your application is in. We'll reach out soon with next steps." : copy.text}
      </p>
      {profile.status === 'approved' && (
        <NextLink
          href="/creators/dashboard"
          className="inline-block mt-6 bg-[#231f20] text-[#FAF7F0] rounded-full px-6 py-3 text-[14px] font-[700]"
          style={body}
        >
          Open creator dashboard
        </NextLink>
      )}
      {profile.status === 'approved' && (
        <button
          type="button"
          onClick={onEdit}
          className="block mx-auto mt-3 text-[13px] text-[#231f20]/60 hover:text-[#231f20]"
          style={body}
        >
          Edit my profile
        </button>
      )}
    </div>
  );
};

const CreatorApplyForm = () => {
  const { isLoggedIn, openLogin } = useCustomerSession();
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [editing, setEditing] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', platform: 'instagram', handle: '', followers: '', interests: [], message: '' }
  });

  // once logged in, load the profile: prefill from the existing application, or the name and email on file
  useEffect(() => {
    if (!isLoggedIn) return;

    getMyProfile()
      .then(({ account: onFile, creator: existing }) => {
        setProfile(existing);
        if (!existing) {
          reset((current) => ({
            ...current,
            name: current.name || onFile.name,
            email: current.email || onFile.email || ''
          }));
          return;
        }

        const account =
          existing.social_accounts.find((item) => item.platform === 'instagram' || item.platform === 'youtube') ||
          existing.social_accounts[0];
        reset({
          name: existing.full_name,
          email: existing.email || '',
          platform: account?.platform === 'youtube' ? 'youtube' : 'instagram',
          handle: account?.handle || account?.url || '',
          followers: account?.followers_count ? String(account.followers_count) : '',
          interests: existing.interests,
          message: existing.bio || ''
        });
      })
      .catch(() => setProfile(null));
  }, [isLoggedIn, reset]);

  const onSubmit = async (values: FormValues) => {
    setServerError('');

    // the form keeps its values while the login sidebar is open
    if (!isLoggedIn) {
      openLogin();
      return;
    }

    // a new, draft or returned application is sent for review; an approved creator only saves
    const submit = !profile || ['draft', 'info_requested', 'rejected'].includes(profile.status);

    try {
      const saved = await saveCreatorProfile({
        full_name: values.name,
        email: values.email,
        bio: values.message || undefined,
        interests: values.interests as CreatorInterest[],
        social_accounts: [
          {
            platform: values.platform,
            handle: /^https?:\/\//i.test(values.handle) ? null : values.handle.replace(/^@/, ''),
            url: socialUrl(values.platform, values.handle),
            followers_count: values.followers ? Number(values.followers) : null
          }
        ],
        submit,
        note: submit ? values.changeNote || undefined : undefined
      });

      setProfile(saved);
      if (submit) {
        setJustSubmitted(true);
      } else {
        setEditing(false);
      }
    } catch (error) {
      setServerError(await apiErrorMessage(error));
    }
  };

  const showStatus = profile && ['pending', 'approved', 'suspended'].includes(profile.status) && !editing;

  let buttonLabel = "Let's make it fresh";
  if (isSubmitting) buttonLabel = 'Submitting…';
  else if (isLoggedIn === false) buttonLabel = 'Log in to apply';
  else if (profile?.status === 'approved') buttonLabel = 'Save profile';
  else if (profile && profile.status !== 'draft') buttonLabel = 'Update and resubmit';

  return (
    <section id="apply" className="px-6 py-16 md:py-24 bg-white scroll-mt-24">
      <div className="max-w-[640px] mx-auto">
        <SectionHeading
          title="Well, this is a fresh beginning."
          subtitle="We'd love to know what makes you, you. Tell us a little about yourself, your content and what you'd like to explore with Origin Fresh."
        />

        <div className="mt-10 bg-[#FAF7F0] border border-[#231f20]/10 rounded-[28px] p-6 md:p-10">
          {showStatus ? (
            <StatusCard profile={profile} justSubmitted={justSubmitted} onEdit={() => setEditing(true)} />
          ) : (
            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {profile?.review_note && (profile.status === 'info_requested' || profile.status === 'rejected') && (
                <div className="rounded-[14px] bg-[#fac510]/15 px-4 py-3 text-[14px] text-[#231f20]" style={body}>
                  <span className="font-[700]">
                    {profile.status === 'rejected' ? 'Not this time. ' : 'We need a little more. '}
                  </span>
                  {profile.review_note}
                </div>
              )}

              <Field label="Your name" error={errors.name?.message}>
                <input {...register('name')} className={inputClass} placeholder="Your name" />
              </Field>
              <Field label="Email address" error={errors.email?.message}>
                <input {...register('email')} type="email" className={inputClass} placeholder="you@email.com" />
              </Field>

              <div className="grid gap-5 sm:grid-cols-[150px_1fr]">
                <Field label="Platform">
                  <select {...register('platform')} className={inputClass}>
                    <option value="instagram">Instagram</option>
                    <option value="youtube">YouTube</option>
                  </select>
                </Field>
                <Field label="Your handle or profile link" error={errors.handle?.message}>
                  <input {...register('handle')} className={inputClass} placeholder="@yourhandle" />
                </Field>
              </div>
              <Field label="Your current audience size (optional)" error={errors.followers?.message}>
                <input {...register('followers')} inputMode="numeric" className={inputClass} placeholder="e.g. 12000" />
              </Field>

              <fieldset style={body}>
                <legend className="mb-2 text-[13px] font-[700] text-[#231f20]">What catches your eye?</legend>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((option) => (
                    <label key={option.value} className="cursor-pointer">
                      <input type="checkbox" value={option.value} {...register('interests')} className="peer sr-only" />
                      <motion.span
                        whileHover={{ scale: 1.08, rotate: -2 }}
                        whileTap={{ scale: 0.88 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 12 }}
                        className="inline-block border border-[#231f20]/25 rounded-full px-4 py-2 text-[14px] text-[#231f20] peer-checked:bg-[#231f20] peer-checked:text-[#FAF7F0] peer-focus-visible:ring-2 ring-[#619269] transition-colors"
                      >
                        {option.label}
                      </motion.span>
                    </label>
                  ))}
                </div>
                {errors.interests && (
                  <span className="block mt-1 text-[12px] text-[#C70000]">{errors.interests.message}</span>
                )}
              </fieldset>

              <Field label="Anything else we should know about you? (optional)">
                <textarea {...register('message')} rows={3} className={inputClass} />
              </Field>

              {/* sending it again after a review: tell the reviewer what changed */}
              {(profile?.status === 'info_requested' || profile?.status === 'rejected') && (
                <Field label="What did you update? (optional)">
                  <textarea
                    {...register('changeNote')}
                    rows={2}
                    className={inputClass}
                    placeholder="e.g. Added my YouTube channel and updated my follower count"
                  />
                </Field>
              )}

              {serverError && (
                <p className="text-[13px] text-[#C70000]" style={body}>
                  {serverError}
                </p>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#231f20] text-[#FAF7F0] rounded-full py-3.5 text-[15px] font-[700] hover:bg-black transition-colors disabled:opacity-60"
                style={body}
              >
                {buttonLabel}
              </motion.button>
              <p className="text-center text-[12px] text-[#231f20]/50" style={body}>
                By submitting, you agree to be contacted by Origin Fresh regarding creator collaborations and programme
                updates. Your information will be handled in accordance with our Privacy Policy.
              </p>
              {isLoggedIn === false && (
                <p className="text-center text-[12px] text-[#231f20]/50" style={body}>
                  Uses your Origin login, so there's no separate account. Your answers stay here while you log in.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default CreatorApplyForm;
