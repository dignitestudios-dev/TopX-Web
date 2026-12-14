/* eslint-disable react/prop-types */
import { useState, useEffect, useRef } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import usaStatesCities from "../../assets/json/usa_states_cities.json";

function SearchableSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  disabled = false,
  error = null,
  includeClearOption = true,
  clearLabel = "None (Clear)",
  specialOption = null,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );
  const visibleOptions = filteredOptions.slice(0, 100);

  const handleSelect = (val) => {
    onChange(val);
    setIsOpen(false);
    setSearchTerm("");
  };

  const displayLabel = value
    ? specialOption && value === specialOption.value
      ? specialOption.label
      : value
    : placeholder;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={Boolean(error)}
        className={`w-full px-3.5 py-3 text-sm border rounded-[12px] outline-none transition flex items-center justify-between text-left ${
          disabled
            ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
            : error
              ? "border-red-400 bg-white text-gray-800 focus:ring-2 focus:ring-red-200 cursor-pointer"
              : "border-gray-300 bg-[#F8F8F899] text-gray-800 focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-200 cursor-pointer hover:border-gray-400"
        }`}
      >
        <span className={`truncate ${!value ? "text-gray-400" : "text-gray-800"}`}>
          {displayLabel}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 ml-2 text-gray-400 transition-transform ${
            isOpen ? "rotate-180 text-orange-500" : ""
          }`}
        />
      </button>

      {isOpen && !disabled && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          <div className="p-2 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
            <Search size={15} className="text-gray-400 shrink-0 ml-1" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search..."
              className="w-full text-xs bg-transparent outline-none text-gray-800 placeholder-gray-400 py-1"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div
            role="listbox"
            tabIndex={-1}
            className="max-h-56 overflow-y-auto divide-y divide-gray-50 text-sm"
          >
            {includeClearOption && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => handleSelect("")}
                className="w-full text-left px-3.5 py-2 text-xs text-gray-500 hover:bg-orange-50 hover:text-orange-600 transition flex items-center justify-between cursor-pointer font-medium bg-gray-50/50"
              >
                <span>{clearLabel}</span>
                {!value && <span className="text-orange-500 text-xs">✓</span>}
              </button>
            )}

            {specialOption && (
              <button
                type="button"
                role="option"
                aria-selected={value === specialOption.value}
                onClick={() => handleSelect(specialOption.value)}
                className={`w-full text-left px-3.5 py-2 text-xs hover:bg-orange-50 hover:text-orange-600 transition flex items-center justify-between cursor-pointer font-semibold ${
                  value === specialOption.value
                    ? "bg-orange-50 text-orange-600"
                    : "text-orange-600 bg-orange-50/20"
                }`}
              >
                <span>{specialOption.label}</span>
                {value === specialOption.value && <span>✓</span>}
              </button>
            )}

            {visibleOptions.length > 0 ? (
              visibleOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={value === opt}
                  onClick={() => handleSelect(opt)}
                  className={`w-full text-left px-3.5 py-2 text-xs hover:bg-orange-50 hover:text-orange-600 transition flex items-center justify-between cursor-pointer ${
                    value === opt
                      ? "bg-orange-50 font-semibold text-orange-600"
                      : "text-gray-700"
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {value === opt && <span>✓</span>}
                </button>
              ))
            ) : (
              <div className="p-3 text-center text-xs text-gray-400">
                No matching results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Dependent State -> City searchable dropdowns (PrizeDeliveryModal style).
 */
export default function StateCitySelect({ state, city, onChange, className = "" }) {
  const stateList = Object.keys(usaStatesCities || {}).sort();
  const availableCities =
    state && usaStatesCities[state] ? usaStatesCities[state] : [];

  const isSavedCustomCity = Boolean(
    state && city && availableCities.length > 0 && !availableCities.includes(city)
  );
  const [isManualCity, setIsManualCity] = useState(isSavedCustomCity);

  useEffect(() => {
    if (
      state &&
      city &&
      availableCities.length > 0 &&
      !availableCities.includes(city)
    ) {
      setIsManualCity(true);
    } else if (!state) {
      setIsManualCity(false);
    }
  }, [state, city, availableCities]);

  const handleStateChange = (nextState) => {
    setIsManualCity(false);
    onChange({ state: nextState, city: "" });
  };

  const handleCitySelect = (nextCity) => {
    if (nextCity === "Other") {
      setIsManualCity(true);
      onChange({ state, city: "" });
    } else {
      setIsManualCity(false);
      onChange({ state, city: nextCity });
    }
  };

  const dropdownCityValue = isManualCity ? "Other" : city || "";

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="profile-state"
            className="text-[14px] font-[500] text-gray-700"
          >
            State <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <SearchableSelect
            id="profile-state"
            value={state}
            onChange={handleStateChange}
            options={stateList}
            placeholder="Select State"
            includeClearOption={true}
            clearLabel="None (Clear)"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="profile-city"
            className="text-[14px] font-[500] text-gray-700"
          >
            City <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <SearchableSelect
            id="profile-city"
            value={dropdownCityValue}
            onChange={handleCitySelect}
            options={availableCities}
            placeholder={state ? "Select City" : "Select state first"}
            disabled={!state}
            includeClearOption={true}
            clearLabel="None (Clear)"
            specialOption={{ label: "Other (Enter manually)", value: "Other" }}
          />
        </div>
      </div>

      {isManualCity && state && (
        <div className="flex flex-col gap-1">
          <label
            htmlFor="profile-custom-city"
            className="text-[14px] font-[500] text-gray-700"
          >
            Specify City
          </label>
          <input
            id="profile-custom-city"
            type="text"
            maxLength={50}
            value={city || ""}
            onChange={(e) => {
              const val = e.target.value.replace(/^\s+/, "");
              onChange({ state, city: val });
            }}
            placeholder="Enter your city name"
            className="w-full px-3.5 py-3 text-sm border border-gray-300 bg-[#F8F8F899] rounded-[12px] outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-200"
          />
        </div>
      )}
    </div>
  );
}
