import React, { useState, useEffect, useRef } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Clean luxury-botanical select dropdown that opens a styled option list below on click.
 * Handles outside clicks and Escape key cleanly.
 */
export default function SelectDropdown({
  id,
  label,
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0] || null;
  const SelectedIcon = selectedOption?.icon || null;

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (optionValue) => {
    onChange?.(optionValue);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-pine mb-1.5">
          {label}
        </label>
      )}

      {/* Clean Select Trigger */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full px-3.5 py-3 sm:px-4 sm:py-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? 'bg-white border-forest ring-2 ring-forest/15 shadow-sm'
            : 'bg-cream/80 hover:bg-white border-line hover:border-forest/60'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {SelectedIcon && (
            <span className="w-9 h-9 rounded-lg bg-mint text-forest flex items-center justify-center shrink-0">
              <SelectedIcon size={18} />
            </span>
          )}
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-pine truncate">
              {selectedOption ? selectedOption.title : placeholder}
            </div>
            {selectedOption?.subtitle && (
              <div className="text-[11px] text-body truncate mt-0.5">
                {selectedOption.subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {selectedOption?.badge && (
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                selectedOption.badgeTone === 'free'
                  ? 'bg-mint text-[#2E7D32]'
                  : 'bg-white border border-line text-pine'
              }`}
            >
              {selectedOption.badge}
            </span>
          )}
          <ChevronDown
            size={17}
            className={`text-body transition-transform duration-200 ${isOpen ? 'rotate-180 text-pine' : ''}`}
          />
        </div>
      </button>

      {/* Clean Dropdown Option List */}
      {isOpen && (
        <div
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 mt-2 rounded-2xl bg-white border border-line shadow-xl p-1.5 z-40 max-h-80 overflow-y-auto ui-enter"
        >
          {options.map((opt) => {
            const Icon = opt.icon || null;
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt.value)}
                className={`w-full px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-mint/85 text-pine'
                    : 'hover:bg-cream text-pine'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {Icon && (
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-white text-forest shadow-2xs'
                          : 'bg-cream text-forest'
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-pine truncate">
                      {opt.title}
                    </div>
                    {opt.subtitle && (
                      <div className="text-[11px] text-body truncate">
                        {opt.subtitle}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {opt.badge && (
                    <span
                      className={`text-xs font-semibold ${
                        opt.badgeTone === 'free' ? 'text-[#2E7D32]' : 'text-pine'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  )}
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      isSelected ? 'bg-pine text-white' : 'text-transparent'
                    }`}
                  >
                    <Check size={12} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
