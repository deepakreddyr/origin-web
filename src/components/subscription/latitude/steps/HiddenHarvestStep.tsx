import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Continent } from '../types';
import { DEFAULT_HOME, GeoPoint, getHomePoint } from '../latitudeData';
import HiddenHarvestCard from '../HiddenHarvestCard';
import { FreePill, Segmented, StepTitle } from '../ui';

// three.js only loads once someone reaches this step
const Globe = dynamic(() => import('../Globe'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] sm:h-[420px] flex items-center justify-center" aria-hidden="true">
      <div className="h-[220px] w-[220px] sm:h-[320px] sm:w-[320px] rounded-full bg-[#F4EFE6] animate-pulse" />
    </div>
  )
});

interface HiddenHarvestStepProps {
  continents: Continent[];
  selected: Continent | null;
  onSelect: (continent: Continent) => void;
}

// Step 2: pick the continent whose free surprises ride along in every crate
const HiddenHarvestStep: React.FC<HiddenHarvestStepProps> = ({ continents, selected, onSelect }) => {
  // the visitor's location lives in localStorage, so read it after mount (and when another tab changes it)
  const [home, setHome] = useState<GeoPoint>(DEFAULT_HOME);
  useEffect(() => {
    const update = () => setHome(getHomePoint());
    update();
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);

  return (
    <>
      <div className="flex items-start gap-3">
        <StepTitle
          title="Unlock a hidden harvest"
          subtitle="Free surprises from a faraway continent, in every crate."
        />
        <FreePill className="mt-1.5 sm:mt-2.5" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_380px] gap-4 md:gap-10 items-center">
        <div className="min-w-0 -mx-4 sm:mx-0">
          <Globe continents={continents} selected={selected} onSelect={onSelect} home={home} />
        </div>
        <div className="flex flex-col gap-4 min-w-0">
          <Segmented
            ariaLabel="Continent"
            value={selected?.slug ?? null}
            onChange={(slug) => {
              const continent = continents.find((item) => item.slug === slug);
              if (continent) onSelect(continent);
            }}
            activeColor={selected?.accent_color}
            columns="grid-cols-2"
            options={continents.map((continent) => ({ value: continent.slug, label: continent.name }))}
          />
          <HiddenHarvestCard continent={selected} />
        </div>
      </div>
    </>
  );
};

export default HiddenHarvestStep;
