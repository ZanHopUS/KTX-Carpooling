'use client';
import { useState } from 'react';
import { DORM_AREAS, DORM_BUILDINGS } from '@/utils/constants';
type DormArea = keyof typeof DORM_BUILDINGS;
export default function DormFields({ initialArea, initialBuilding }: { initialArea?: string | null; initialBuilding?: string | null }) {
  const defaultArea: DormArea = initialArea === 'KHU_A' ? 'KHU_A' : 'KHU_B';
  const [area, setArea] = useState<DormArea>(defaultArea);
  const [building, setBuilding] = useState(() => (DORM_BUILDINGS[defaultArea] as readonly string[]).includes(initialBuilding || '') ? initialBuilding! : DORM_BUILDINGS[defaultArea][0]);
  return <>
    <label className="field-label">Khu KTX<select name="dormArea" className="field" value={area} onChange={event => {
      const next: DormArea = event.target.value === 'KHU_A' ? 'KHU_A' : 'KHU_B';
      setArea(next); setBuilding(DORM_BUILDINGS[next][0]);
    }}>{DORM_AREAS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label className="field-label">Tòa nhà<select name="dormBuilding" className="field" value={building} onChange={event => setBuilding(event.target.value)}>{DORM_BUILDINGS[area].map(item => <option key={item} value={item}>{item}</option>)}</select></label>
  </>;
}
