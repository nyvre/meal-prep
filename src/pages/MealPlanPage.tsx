import { useState } from 'react';
import type { MealPlan, MealSlot } from '../types/mealPlan';
import { MEAL_SLOTS } from '../types/mealPlan';
import { calculateAvailability } from '../services/shopping';
import { MealCard } from '../components/MealCard';
const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export function MealPlanPage({plan,available}:{plan:MealPlan;available:Record<string,number>}) {
 const days=plan.days.filter((d):d is NonNullable<typeof d>=>d!==null);
 const today=new Date().toISOString().slice(0,10);
 const [selected,setSelected]=useState(days.some(d=>d.date===today)?today:days[0]?.date??'');
 const [manual,setManual]=useState<Record<string,boolean>>({});
 const day=days.find(d=>d.date===selected)??days[0];
 const hour=new Date().getHours(),current:MealSlot=hour<12?'breakfast':hour<17?'lunch':'dinner';
 const state=calculateAvailability(plan,available);
 if(!day)return <main><h1>{plan.name}</h1><p>No days are available in this plan.</p></main>;
 const ready=state.dayAvailable(day.date);
 return <main><p className="eyebrow">YOUR WEEK</p><h1>{plan.name}</h1><div className="day-tabs">{days.map(d=>{const dt=new Date(d.date+'T12:00:00');return <button className={selected===d.date?'selected day-tab':'day-tab'} key={d.date} onClick={()=>setSelected(d.date)}><small>{dayNames[dt.getDay()]}</small><b>{dt.getDate()}</b><i className={'mini-dot '+(state.dayAvailable(d.date)?'ok':'missing')}/></button>})}</div><h2>{new Date(day.date+'T12:00:00').toLocaleDateString('en-US',{day:'numeric',month:'long'})}</h2><p className={ready?'good':'needs'}>{ready?'Everything is ready':'Some ingredients are missing'}</p>{MEAL_SLOTS.map(slot=>{const meal=day.meals[slot],key=`${day.date}:${slot}`;return <MealCard key={key} meal={meal} slot={slot} open={manual[key]??slot===current} onToggle={()=>setManual({...manual,[key]:!(manual[key]??slot===current)})} available={!meal||state.meals[key]?.available===state.meals[key]?.total}/>})}</main>;
}
