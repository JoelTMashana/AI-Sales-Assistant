"use client";

import { useAppStore } from "@/lib/store";

type Mode = "shop" | "recreate" | "occasion" | "try-on";

type ModeSwitcherProps = {
  mode: Mode;
  setMode: (mode: Mode) => void;
};

export const ModeSwitcher = ({ mode, setMode }: ModeSwitcherProps) => {
  const isTryingOn = useAppStore((s) => s.isTryingOn);
  const setToast = useAppStore((s) => s.setToast);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextMode = e.target.value as Mode;

    if (isTryingOn) {
      setToast({
        type: "info",
        message: "Please wait for the try-on to finish before changing mode.",
      });
      return;
    }

    setMode(nextMode);
  };

  return (
    <div className="fixed top-4 left-4 z-50">
      <select
        value={mode}
        onChange={handleChange}
        className="text-xs rounded-md border px-2 py-1 bg-white shadow-sm"
      >
        <option value="shop">Shop</option>
        <option value="recreate">Recreate</option>
        <option value="occasion">Occasion</option>
        <option value="try-on">Try On</option>
      </select>
    </div>
  );
};
