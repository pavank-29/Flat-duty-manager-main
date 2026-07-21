'use client';

import { useState, useEffect } from 'react';
import { DutySettings, DEFAULT_SETTINGS } from '../utils/dutyEngine';

const SETTINGS_KEY = 'flat_duty_manager_settings';

export function useSettings() {
  const [settings, setSettings] = useState<DutySettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Basic validation
        if (parsed.cleaningStartSunday && parsed.nightTiffinStartDate && parsed.morningTiffinStartDate) {
          setSettings(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to load settings from localStorage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveSettings = (newSettings: DutySettings) => {
    setSettings(newSettings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (e) {
      console.error('Failed to save settings to localStorage:', e);
    }
  };

  return { settings, saveSettings, isLoaded };
}
