import React, { useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { recordAttribution } from '@/features/Creators/services/creatorApi';
import { destinationPath } from '@/features/Creators/utils/links';
import { body } from '@/components/creators/constants';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

/**
 * Creator link landing: originfresh.in/ref/{CODE}?link_id={TOKEN}
 * Records the click with the backend, then sends the visitor where the creator pointed.
 * Runs in the browser only, so link-preview bots don't count as clicks.
 * When the app is installed, universal / app links open the app instead of this page.
 */
const CreatorRefPage = () => {
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady) return;

    const query = router.query;
    const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || '';
    const linkId = first(query.link_id);

    if (!linkId) {
      router.replace('/');
      return;
    }

    const utm = Object.fromEntries(UTM_KEYS.map((key) => [key, first(query[key])]).filter(([, value]) => value));

    recordAttribution({ code: first(query.code), linkId, utm }).then((result) => {
      router.replace(destinationPath(result.destination));
    });
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Head>
        <title>Origin Fresh</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main className="min-h-screen flex items-center justify-center bg-[#FAF7F0]">
        <div className="flex flex-col items-center gap-4" style={body}>
          <span className="w-8 h-8 rounded-full border-2 border-[#231f20]/15 border-t-[#231f20] animate-spin" />
          <p className="text-[14px] text-[#231f20]/60">Taking you to Origin…</p>
        </div>
      </main>
    </>
  );
};

export default CreatorRefPage;
