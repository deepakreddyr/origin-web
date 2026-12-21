import React from 'react';
import { SubscriptionInfo } from './subscriptionTypes';

interface Props {
  continent: NonNullable<SubscriptionInfo['continent']>;
  // true once the first crate has been delivered: the surprises are no longer a secret
  revealed: boolean;
}

// Subscription box: the free surprises from the chosen continent, sealed until the first crate arrives
const HiddenHarvest = ({ continent, revealed }: Props) => {
  const accent = continent.accent_color || '#231F20';
  const teasers = continent.teasers.slice(0, 3);
  const count = teasers.length;

  return (
    <div className="mt-[1vw] mob:mt-[3.5vw] bg-white border border-[#F2EEE4] rounded-[.9vw] mob:rounded-[3.2vw] p-[.9vw] mob:p-[3.5vw] font-[SofiaPro]">
      <div className="flex items-start justify-between gap-[.8vw] mob:gap-[2.5vw]">
        <div className="min-w-0">
          <p className="uppercase tracking-[0.08em] font-semibold text-[.7vw] mob:text-[2.6vw] text-[#231F2099]">
            Hidden harvest
          </p>
          <p className="font-[Recoleta] font-bold text-[1.05vw] mob:text-[4vw] text-[#231F20] leading-tight mt-[.15vw] mob:mt-[.6vw]">
            {count > 0 ? `${count} surprises from ${continent.name}` : `Surprises from ${continent.name}`}
          </p>
        </div>
        <span className="shrink-0 px-[.6vw] mob:px-[2.2vw] py-[.15vw] mob:py-[.6vw] rounded-full bg-[#E8F3EC] text-[#1E6B45] font-bold uppercase tracking-[0.08em] text-[.7vw] mob:text-[2.6vw]">
          Free
        </span>
      </div>

      {count > 0 && (
        <ul className="grid grid-cols-3 gap-[.7vw] mob:gap-[2.5vw] mt-[.8vw] mob:mt-[3vw]">
          {teasers.map((teaser, index) => {
            const show = revealed && !teaser.is_mystery;
            const hint = teaser.origin_country || teaser.partner_brand;
            return (
              <li key={`${teaser.title}-${index}`} className="flex flex-col items-center text-center min-w-0">
                <span
                  className="w-full aspect-square rounded-[.7vw] mob:rounded-[2.6vw] overflow-hidden flex items-center justify-center border border-dashed"
                  style={{ borderColor: `${accent}66`, background: `${accent}12` }}
                >
                  {show && teaser.image ? (
                    <img src={teaser.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-[Recoleta] font-bold text-[1.5vw] mob:text-[6vw]" style={{ color: accent }}>
                      {show && teaser.title ? teaser.title.charAt(0) : '?'}
                    </span>
                  )}
                </span>
                <span className="w-full truncate font-semibold text-[.8vw] mob:text-[3vw] text-[#231F20] mt-[.4vw] mob:mt-[1.5vw]">
                  {show ? teaser.title : teaser.is_mystery ? 'Mystery' : 'Sealed'}
                </span>
                {hint && (
                  <span className="w-full truncate text-[.75vw] mob:text-[2.8vw] text-[#231F2099]">from {hint}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="flex items-center gap-[.5vw] mob:gap-[1.5vw] text-[.8vw] mob:text-[3vw] text-[#231F2099] mt-[.8vw] mob:mt-[3vw]">
        <span
          className="inline-block w-[.45vw] h-[.45vw] mob:w-[1.6vw] mob:h-[1.6vw] rounded-full"
          style={{ background: accent }}
        />
        {revealed
          ? 'Unwrapped in your crate. More in every Sunday box.'
          : 'Tucked into every crate, revealed at your door'}
      </p>
    </div>
  );
};

export default HiddenHarvest;
