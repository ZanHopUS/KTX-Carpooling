'use client';
import {useSyncExternalStore} from 'react';
const subscribe=()=>()=>{};
const clientSnapshot=()=>true;
const serverSnapshot=()=>false;

// Controlled inputs must not accept autofill before React owns their state.
export function useHydrated(){return useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);}
