/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Employee, AttendanceRecord, LocationDescriptor } from '../types';
import { Clock, MapPin, Camera, UserCheck, AlertCircle, ShieldCheck, KeyRound, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GEOLOCATION_PRESETS, AVATAR_MALE } from '../mockData';

interface KioskClockProps {
  employees: Employee[];
  attendanceRecords: AttendanceRecord[];
  onClockAction: (employeeId: string, type: 'In' | 'Out', location: LocationDescriptor, photoDataUrl: string | null, notes: string) => void;
}

export default function KioskClock({ employees, attendanceRecords, onClockAction }: KioskClockProps) {
  const [time, setTime] = useState(new Date());
  
  // States for Security PIN Wall
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [pinBuffer, setPinBuffer] = useState<string>('');
  const [authenticatedEmployee, setAuthenticatedEmployee] = useState<Employee | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  // States for location tracking
  const [currentLocation, setCurrentLocation] = useState<LocationDescriptor | null>(null);
  const [selectedLocationPreset, setSelectedLocationPreset] = useState<number>(0);
  const [isTrackingLocation, setIsTrackingLocation] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // States for capturing verification photos
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>('');
  const [isLiveCamera, setIsLiveCamera] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // 1. Ticking Digital Clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 2. Default initial location configuration
  useEffect(() => {
    handleFetchLocation(selectedLocationPreset);
  }, [selectedLocationPreset]);

  // Clean raw stream
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
      }
    };
  }, [cameraStream]);

  // Handle Fetching Real Location or Presets
  const handleFetchLocation = (presetIdx: number) => {
    setIsTrackingLocation(true);
    setLocationError(null);

    // If "custom manual geolocation" requested via GPS API
    if (presetIdx === -1) {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setCurrentLocation({
              latitude: Number(pos.coords.latitude.toFixed(6)),
              longitude: Number(pos.coords.longitude.toFixed(6)),
              accuracy: Math.round(pos.coords.accuracy),
              label: 'GPS Coordinates Verified'
            });
            setIsTrackingLocation(false);
          },
          (err) => {
            console.warn("GPS lock failed, falling back to preset:", err.message);
            setLocationError("Could not retrieve precise GPS coordinates. Please select a site location overlay.");
            // Auto fallback to preset 0
            setSelectedLocationPreset(0);
            setIsTrackingLocation(false);
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      } else {
        setLocationError("GPS geolocation not supported on this browser.");
        setSelectedLocationPreset(0);
        setIsTrackingLocation(false);
      }
    } else {
      // Set Selected Preset
      const preset = GEOLOCATION_PRESETS[presetIdx];
      setCurrentLocation({
        latitude: preset.latitude,
        longitude: preset.longitude,
        label: preset.label
      });
      setIsTrackingLocation(false);
    }
  };

  // Keyboard PIN buttons actions
  const handlePinInput = (num: string) => {
    if (pinBuffer.length < 4) {
      const nextPin = pinBuffer + num;
      setPinBuffer(nextPin);
      setPinError(null);
      
      // Auto-validate once 4 characters typed
      if (nextPin.length === 4) {
        validatePin(nextPin);
      }
    }
  };

  const validatePin = (pin: string) => {
    const emp = employees.find(e => e.id === selectedEmpId);
    if (!emp) {
      setPinError("Invalid employee selected.");
      setPinBuffer('');
      return;
    }

    if (emp.pin === pin) {
      setAuthenticatedEmployee(emp);
      setPinError(null);
    } else {
      setPinError("Security PIN validation failed. Please try again.");
      setPinBuffer('');
    }
  };

  const logoutEmployee = () => {
    setAuthenticatedEmployee(null);
    setPinBuffer('');
    setPhotoData(null);
    setNotes('');
    stopCamera();
  };

  // Live video capture logic
  const startCamera = async () => {
    setCameraError(null);
    setIsLiveCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error("Play error:", e));
      }
    } catch (err: any) {
      console.warn("Camera hardware access denied/unavailable:", err);
      setCameraError("Camera blocked or unavailable inside sandbox environment. Switched to file upload / scene generation simulator.");
      setIsLiveCamera(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsLiveCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 300;
      canvas.height = 225;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        // Add watermark overlay details onto the picture
        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(0, canvas.height - 35, canvas.width, 35);
        ctx.font = "10px monospace";
        ctx.fillStyle = "#10b981";
        const getCoordClockStr = (d: Date) => {
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          const h = String(d.getHours()).padStart(2, '0');
          const min = String(d.getMinutes()).padStart(2, '0');
          const s = String(d.getSeconds()).padStart(2, '0');
          const offset = -d.getTimezoneOffset();
          const sign = offset >= 0 ? '+' : '-';
          const offsetHrs = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
          const offsetMins = String(Math.abs(offset) % 60).padStart(2, '0');
          return `${y}-${m}-${day} ${h}:${min}:${s} GMT${sign}${offsetHrs}:${offsetMins}`;
        };
        ctx.fillText(`GEO-LOCK: ${currentLocation?.label || 'Verified'}`, 8, canvas.height - 20);
        ctx.fillText(`COORD CLOCK: ${getCoordClockStr(new Date())}`, 8, canvas.height - 8);
        
        setPhotoData(canvas.toDataURL('image/jpeg'));
        stopCamera();
      }
    }
  };

  // Image upload handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoData(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Mock Photo generator fallback (to assist testing easily)
  const generateSimulatedPhoto = (type: 'office' | 'warehouse') => {
    const timeStr = time.toLocaleTimeString();
    const mockPhotoSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="%231E293B"/><text x="160" y="100" fill="%2394A3B8" font-family="monospace" font-size="14" text-anchor="middle" font-weight="bold">SIMULATED ${type.toUpperCase()} CAMS</text><text x="160" y="130" fill="%2310B981" font-family="monospace" font-size="12" text-anchor="middle">ACTIVE GEO-LOCK POS</text><rect x="15" y="15" width="290" height="210" fill="none" stroke="%23334155" stroke-width="2"/><circle cx="160" cy="170" r="15" fill="%23475569"/><text x="160" y="210" fill="%2338BDF8" font-family="monospace" font-size="11" text-anchor="middle">${timeStr}</text></svg>`;
    setPhotoData(mockPhotoSvg);
  };

  // Final submit handler for clock action
  const handleSubmitClock = (actionType: 'In' | 'Out') => {
    if (!authenticatedEmployee) return;
    if (!currentLocation) {
      setPinError("Location mapping pending. Enable geolocation parameters.");
      return;
    }

    onClockAction(
      authenticatedEmployee.id,
      actionType,
      currentLocation,
      photoData,
      notes.trim() || (actionType === 'In' ? 'Standard Shift Entry' : 'Standard Shift Departure')
    );

    const empName = authenticatedEmployee.name;
    setShowSuccessToast(`${empName} successfully Clocked ${actionType}!`);
    setTimeout(() => {
      setShowSuccessToast(null);
    }, 4500);

    logoutEmployee();
    setSelectedEmpId('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto px-4 py-2">
      
      {/* LEFT PANEL: Live Digital Kiosk Hub */}
      <div className="bento-card lg:col-span-5 flex flex-col items-center justify-between min-h-[580px]">
        {/* Kiosk Header */}
        <div className="w-full text-center pb-4 border-b-2 border-slate-200">
          <span className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Live Terminal Node
          </span>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 font-sans">Kiosk Hub</h2>
          <p className="text-xs text-slate-500 font-medium">Secure entry-exit portal for team shifts</p>
        </div>

        {/* Real-time Ticking Dial Display */}
        <div className="my-8 text-center bg-indigo-50/40 border-2 border-indigo-100 w-full p-6 rounded-2xl">
          <Clock className="w-8 h-8 mx-auto text-brand-600 mb-2 animate-pulse" />
          <div className="text-4xl font-bold tracking-tight text-brand-900 font-mono select-none" id="ticking-kiosk-clock">
            {time.toLocaleTimeString([], { hour12: false })}
          </div>
          <div className="text-xs text-brand-700 font-semibold mt-1.5 uppercase tracking-wider font-mono">
            {time.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {/* Core Control / Selection Flow */}
        <div className="w-full space-y-4">
          <AnimatePresence mode="wait">
            {!authenticatedEmployee ? (
              <motion.div
                key="emp_selector"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div>
                  <label htmlFor="employee-select" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5 font-mono">Select Employee Name</label>
                  <select
                    id="employee-select"
                    value={selectedEmpId}
                    onChange={(e) => {
                      setSelectedEmpId(e.target.value);
                      setPinBuffer('');
                      setPinError(null);
                    }}
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all shadow-xs"
                  >
                    <option value="">-- select your profile to log in --</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.role}) • Currently [{e.status}]
                      </option>
                    ))}
                  </select>
                </div>

                {/* Pin Entry Form when user is selected */}
                {selectedEmpId && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-4 pt-2"
                  >
                    <div className="flex justify-between items-center bg-slate-50 border-2 border-slate-200/80 rounded-xl px-4 py-2">
                      <div className="flex items-center gap-2 text-slate-600">
                        <KeyRound className="w-4 h-4 text-slate-400" />
                        <span className="text-xs font-semibold font-mono">Authentication PIN</span>
                      </div>
                      <div className="flex gap-1.5">
                        {[0, 1, 2, 3].map((idx) => (
                          <div
                            key={idx}
                            className={`w-3 h-3 rounded-full border transition-all duration-150 ${
                              pinBuffer.length > idx 
                                ? 'bg-brand-600 border-brand-600 scale-110' 
                                : 'bg-slate-200 border-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {pinError && (
                      <div className="flex items-start gap-2 bg-rose-50 text-rose-800 text-xs p-3 rounded-lg border-2 border-rose-200">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <span>{pinError}</span>
                      </div>
                    )}

                    {/* Compact Interactive Numpad */}
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Submit'].map((val) => {
                        const isAction = val === 'Clear' || val === 'Submit';
                        return (
                          <button
                            key={val}
                            id={`numpad-btn-${val}`}
                            type="button"
                            onClick={() => {
                              if (val === 'Clear') {
                                setPinBuffer('');
                                setPinError(null);
                              } else if (val === 'Submit') {
                                validatePin(pinBuffer);
                              } else {
                                handlePinInput(val);
                              }
                            }}
                            className={`py-2 rounded-xl text-sm font-semibold transition-all active:scale-95 duration-100 border-2 ${
                              isAction 
                                ? val === 'Clear'
                                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 border-slate-300'
                                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 border-emerald-300'
                                : 'bg-slate-50 text-slate-800 hover:bg-slate-100 border-slate-200/80 shadow-xs'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>

                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="emp_auth_welcome"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4 bg-indigo-50/30 rounded-2xl p-4 border-2 border-brand-100/80 text-center"
              >
                <div className="relative inline-block">
                  <img
                    src={authenticatedEmployee.avatar || AVATAR_MALE}
                    alt={authenticatedEmployee.name}
                    className="w-16 h-16 rounded-full mx-auto border-2 border-brand-600 bg-white p-0.5 shadow-sm"
                    referrerPolicy="no-referrer"
                  />
                  <span className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                    authenticatedEmployee.status === 'In' ? 'bg-emerald-500' : 'bg-rose-500'
                  }`} />
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{authenticatedEmployee.name}</h3>
                  <p className="text-xs text-brand-700 font-semibold uppercase tracking-wider font-mono">{authenticatedEmployee.role}</p>
                </div>

                <div className="flex justify-center gap-1.5 w-full">
                  <button
                    onClick={logoutEmployee}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
                  >
                    Switch Account
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Kiosk footer logs / details */}
        <div className="w-full text-center text-[10px] text-slate-400 font-mono mt-4 pt-3 border-t border-slate-100">
          SECURE IP LOCK • SYSTEM HIGH COGNIZANCE
        </div>
      </div>

      {/* RIGHT PANEL: Location Proofs, Picture Submissions, and Clock Action */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Toast notification overlay */}
        <AnimatePresence>
          {showSuccessToast && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="flex items-center gap-3 bg-emerald-600 text-white p-4 rounded-xl shadow-lg border-2 border-emerald-500"
            >
              <ShieldCheck className="w-5 h-5 text-emerald-100 shrink-0" />
              <div>
                <span className="font-bold text-sm block">Success Authorization Granted</span>
                <span className="text-xs text-emerald-100 font-medium">{showSuccessToast}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bento-card overflow-hidden !p-0">
          <div className="border-b-2 border-slate-200 bg-slate-50/60 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand-600" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm tracking-tight">Location Verification & Geofencing</h3>
                <p className="text-xs text-slate-500 font-mono">Assigns and logs security coordinates during shifts</p>
              </div>
            </div>
          </div>
          
          <div className="p-6 space-y-4">
            {/* Geolocation selector & verification */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="geo-preset-select" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5 font-mono">Select Working Site Preset</label>
                <select
                  id="geo-preset-select"
                  value={selectedLocationPreset}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSelectedLocationPreset(val);
                  }}
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all font-sans"
                >
                  {GEOLOCATION_PRESETS.map((p, idx) => (
                    <option key={idx} value={idx}>{p.label}</option>
                  ))}
                  <option value="-1">📡 Use Real-time GPS Coordinates</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Adjust coordinate sources here. System verifies exact coordinates during logging.
                </p>
              </div>

              {/* Coordinates HUD */}
              <div className="bg-slate-900 rounded-xl p-4 text-xs font-mono text-emerald-400 flex flex-col justify-between border-2 border-slate-700 shadow-inner relative overflow-hidden">
                <div className="absolute right-2 top-2 w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-sans tracking-wide">Coordinate Transceiver Status</div>
                  <div><span className="text-slate-500">LAT:</span> {currentLocation ? currentLocation.latitude.toFixed(6) : '0.000000'} N</div>
                  <div><span className="text-slate-500">LNG:</span> {currentLocation ? currentLocation.longitude.toFixed(6) : '0.000000'} E</div>
                  <div><span className="text-slate-500">LOC:</span> <span className="text-sky-400 font-sans font-semibold">{currentLocation?.label || 'Assigning...'}</span></div>
                </div>
                
                <div className="border-t border-slate-800 pt-2 mt-2 flex justify-between items-center text-[10px]">
                  <span className="text-slate-500 font-sans">Geofence parameters:</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-900 text-emerald-500 font-mono">STABLE LOCK</span>
                </div>
              </div>
            </div>

            {locationError && (
              <div className="flex items-start gap-2 bg-rose-50 text-rose-800 text-xs p-3 rounded-lg border-2 border-rose-100">
                <AlertCircle className="w-4.5 h-4.5 text-rose-500 shrink-0" />
                <span>{locationError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Photo Proof Submission Box */}
        <div className="bento-card overflow-hidden !p-0">
          <div className="border-b-2 border-slate-200 bg-slate-50/60 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-brand-600 animate-pulse" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm tracking-tight">Photo Proof Verification</h3>
                <p className="text-xs text-slate-500 font-medium">Verify employee identity and location proof screenshot</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {/* Split layout for capture and preview */}
            <div className="flex flex-col md:flex-row gap-6 items-center">
              
              {/* Photo Input options */}
              <div className="w-full md:w-1/2 flex flex-col gap-3">
                {isLiveCamera ? (
                  <div className="relative aspect-[4/3] w-full bg-black rounded-lg overflow-hidden border border-slate-300">
                    <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" playsInline muted />
                    <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="bg-brand-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-brand-700 transition shadow-md active:scale-95"
                      >
                        Snap Frame
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-800 transition shadow-md"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="w-full py-3 px-4 border border-dashed border-slate-300 hover:border-brand-500 rounded-xl flex items-center justify-center gap-2.5 text-xs text-slate-600 hover:text-brand-700 font-semibold transition bg-slate-50 hover:bg-brand-50/20 shadow-xs"
                    >
                      <Camera className="w-4 h-4 text-slate-500" />
                      Take Photo with Webcam
                    </button>

                    <div className="relative border border-slate-200 rounded-xl p-3 bg-slate-50 hover:border-brand-300 transition-all flex items-center justify-center text-center">
                      <input
                        type="file"
                        id="camera-photo-upload"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
                        <ImageIcon className="w-4 h-4 text-slate-500" />
                        <span>Upload photo coordinates proof</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => generateSimulatedPhoto('office')}
                        className="flex-1 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-600 bg-white hover:bg-slate-50 transition"
                      >
                        Simulate Office Snap
                      </button>
                      <button
                        type="button"
                        onClick={() => generateSimulatedPhoto('warehouse')}
                        className="flex-1 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-600 bg-white hover:bg-slate-50 transition"
                      >
                        Simulate Warehouse Snap
                      </button>
                    </div>
                  </div>
                )}

                {cameraError && (
                  <div className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                    {cameraError}
                  </div>
                )}
              </div>

              {/* Photo Display Preview */}
              <div className="w-full md:w-1/2 flex justify-center">
                <div className="relative aspect-[4/3] w-full max-w-[260px] bg-slate-50 border border-slate-200/60 rounded-xl flex flex-col items-center justify-center overflow-hidden shadow-xs">
                  {photoData ? (
                    <>
                      <img src={photoData} alt="Verification snapshot previewed" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <button
                        onClick={() => setPhotoData(null)}
                        className="absolute top-2 right-2 bg-slate-900/80 text-white rounded-full p-1.5 hover:bg-slate-800 transition shadow-sm text-xs"
                        title="Clear Photo"
                      >
                        ✕
                      </button>
                      <div className="absolute bottom-0 left-0 right-0 bg-emerald-600/90 text-white text-[10px] text-center font-semibold py-1">
                        PHOTO PROOF READY
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4">
                      <Camera className="w-8 h-8 mx-auto text-slate-305 mb-2" />
                      <span className="text-xs text-slate-400 font-medium">No Snapshot captured yet</span>
                      <p className="text-[10px] text-slate-400 mt-1">Please use webcam, mock generated inputs, or upload photo</p>
                    </div>
                  )}
                </div>
                         </div>
          </div>
        </div>

        {/* Final Trigger Panel */}
        <div className="bento-card overflow-hidden">
          <div className="space-y-4">
            <div>
              <label htmlFor="clock-notes" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5 font-mono">Optional Shift Notes / Comments</label>
              <textarea
                id="clock-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe current assignment, site transfers, or task milestones (e.g., Starting Cargo dispatch review)..."
                className="w-full rounded-xl border-2 border-slate-200 px-4 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all shadow-xs"
              />
            </div>

            {authenticatedEmployee ? (
              <div className="grid grid-cols-2 gap-4 pt-2 font-sans">
                {/* Clock In action */}
                <button
                  id="clock-in-btn"
                  type="button"
                  onClick={() => handleSubmitClock('In')}
                  disabled={authenticatedEmployee.status === 'In'}
                  className={`py-4 rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow-xs border-2 ${
                    authenticatedEmployee.status === 'In'
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 hover:shadow-emerald-100 hover:shadow-md cursor-pointer active:scale-98'
                  }`}
                >
                  <span className="text-base uppercase tracking-wider font-bold">Clock Shift In</span>
                  <span className="text-[10px] font-semibold font-mono">Current: clocked {authenticatedEmployee.status}</span>
                </button>

                {/* Clock Out action */}
                <button
                  id="clock-out-btn"
                  type="button"
                  onClick={() => handleSubmitClock('Out')}
                  disabled={authenticatedEmployee.status === 'Out'}
                  className={`py-4 rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow-xs border-2 ${
                    authenticatedEmployee.status === 'Out'
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 hover:shadow-rose-100 hover:shadow-md cursor-pointer active:scale-98'
                  }`}
                >
                  <span className="text-base uppercase tracking-wider font-bold">Clock Shift Out</span>
                  <span className="text-[10px] font-semibold font-mono">Current: clocked {authenticatedEmployee.status}</span>
                </button>
              </div>
            ) : (
              <div className="py-4 bg-indigo-50/20 rounded-xl px-4 border-2 border-dashed border-indigo-200 text-center text-xs text-indigo-800 font-bold font-mono">
                🔒 SECURITY SYSTEM ENFORCED • SELECT ACTIVE PROFILE & ENTER VALID 4-DIGIT PIN CREDENTIALS ABOVE TO INITIATE CLOCK ACTIONS
              </div>
            )}
          </div>
        </div>      </div>

      </div>

    </div>
  );
}
