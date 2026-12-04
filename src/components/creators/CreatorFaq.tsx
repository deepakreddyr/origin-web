import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import SectionHeading from './SectionHeading';
import { body, heading } from './constants';

const faqs = [
  {
    q: 'How can I collaborate with Origin Fresh?',
    a: 'Apply through our Creator Club application form. If selected, our team will get in touch to discuss suitable collaboration opportunities.'
  },
  {
    q: 'Who can join the Origin Fresh Creator Programme?',
    a: 'Food influencers, recipe creators, lifestyle content creators, home chefs and anyone with an engaged community and an interest in food and fresh experiences. We consider content quality, audience relevance and engagement alongside follower count.'
  },
  {
    q: 'Do I need a minimum number of followers?',
    a: 'Not necessarily. We welcome nano, micro and macro creators. Follower count is not the only factor in our selection process.'
  },
  {
    q: 'How do barter collaborations work?',
    a: 'Selected creators receive an agreed selection of Origin Fresh products in exchange for mutually agreed content deliverables.'
  },
  {
    q: 'Does Origin Fresh offer paid brand collaborations?',
    a: 'Paid and hybrid brand collaborations may be offered to selected creators depending on campaign requirements, profile suitability and agreed commercial terms.'
  },
  {
    q: 'How does the affiliate marketing programme work?',
    a: 'Approved creators receive a unique Origin Fresh referral link. When someone makes an eligible purchase through that link, the creator earns a commission as per the programme terms.'
  },
  {
    q: 'How much can I earn through affiliate marketing?',
    a: 'Commission rates and earning structures will be shared with approved affiliate creators during onboarding.'
  },
  {
    q: 'Can I participate in multiple collaboration programmes?',
    a: 'Yes. Depending on your profile, eligibility and campaign requirements, you may be considered for multiple opportunities.'
  },
  {
    q: 'Does Origin Fresh collaborate with creators across cities?',
    a: 'Our collaborations depend on delivery availability and campaign requirements. Share your city in the application and our team will let you know about relevant opportunities.'
  },
  {
    q: 'What happens after I apply?',
    a: 'Our team reviews your application and contacts selected creators with the next steps and relevant collaboration opportunities.'
  }
];

const CreatorFaq = () => {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="px-6 py-16 md:py-24">
      <div className="max-w-[800px] mx-auto">
        <SectionHeading title="A few things you might be wondering." />
        <div className="mt-12 divide-y divide-[#231f20]/10 border-y border-[#231f20]/10">
          {faqs.map((faq, i) => {
            const isOpen = open === i;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-center justify-between gap-6 py-5 text-left"
                >
                  <span className="text-[18px] md:text-[20px] text-[#231f20] font-[500]" style={heading}>
                    {faq.q}
                  </span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className="shrink-0 text-[#231f20]">
                    <Plus size={20} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 pr-10 text-[15px] text-[#231f20]/70" style={body}>
                        {faq.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CreatorFaq;
