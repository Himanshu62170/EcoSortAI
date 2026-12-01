import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  Recycle,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../hooks/useTheme.tsx';
import { classifyWasteImageApi, extractApiError } from '../services/api.ts';
import type { ClassificationResult, WasteCategoryKey } from '../types/index.ts';

const CATEGORY_LABELS: Record<WasteCategoryKey, string> = {
  cardboard: 'Cardboard',
  glass: 'Glass',
  metal: 'Metal',
  paper: 'Paper',
  plastic: 'Plastic',
  trash: 'Residual Trash',
};

type InputMode = 'upload' | 'camera';

export function ClassifierPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [inputMode, setInputMode] = useState<InputMode>('upload');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCameraStream = useCallback(
    async (preferredFacing: 'environment' | 'user') => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          'Camera capture is not supported in this browser or context. Please upload an image file instead.'
        );
        return;
      }

      stopCameraStream();
      setCameraStarting(true);
      setError(null);

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: preferredFacing },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            },
            audio: false,
          });
        } catch {
          // Fallback to any available video device (common on desktop webcams)
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        setCameraActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => {
              // Autoplay may already be active
            });
          }
        });
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setError(
            'Camera permission was denied. Please allow camera access in your browser settings or upload an image file.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setError('No camera device was detected on this system.');
        } else {
          setError('Unable to access camera. Please check device permissions or upload an image.');
        }
      } finally {
        setCameraStarting(false);
      }
    },
    [stopCameraStream]
  );

  // Ensure camera stream and preview object URLs are cleaned up on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleModeChange = (nextMode: InputMode) => {
    if (nextMode === inputMode) return;
    setError(null);
    setInputMode(nextMode);
    if (nextMode === 'camera') {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSelectedFile(null);
      setResult(null);
      void startCameraStream(facingMode);
    } else {
      stopCameraStream();
    }
  };

  const handleFlipCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    void startCameraStream(nextFacing);
  };

  const handleFileSelection = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Unsupported file type. Please upload a JPG, JPEG, or PNG image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image exceeds the 5 MB size limit. Please choose a smaller file.');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelection(e.target.files?.[0]);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    handleFileSelection(e.dataTransfer.files?.[0]);
  };

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (inputMode === 'camera') {
      void startCameraStream(facingMode);
    }
  };

  const runClassification = async (fileToClassify: File) => {
    setLoading(true);
    setError(null);
    try {
      const prediction = await classifyWasteImageApi(fileToClassify);
      setResult(prediction);
    } catch (err) {
      setError(extractApiError(err, 'Classification failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleClassify = async () => {
    if (!selectedFile) {
      setError('Please select or drop a waste image first.');
      return;
    }
    await runClassification(selectedFile);
  };

  const handleCaptureAndClassify = async () => {
    const video = videoRef.current;
    if (!video || !cameraActive || video.videoWidth === 0 || video.videoHeight === 0) {
      setError('Camera feed is not ready yet. Please wait a moment and try again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Unable to initialize image capture canvas.');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
    );
    if (!blob) {
      setError('Failed to capture photo from camera feed.');
      return;
    }

    const capturedFile = new File([blob], `camera-capture-${Date.now()}.jpg`, {
      type: 'image/jpeg',
    });

    stopCameraStream();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(capturedFile);
    setPreviewUrl(URL.createObjectURL(capturedFile));
    setResult(null);

    await runClassification(capturedFile);
  };

  const probabilityData = result
    ? (Object.entries(result.probabilities) as Array<[WasteCategoryKey, number]>)
        .map(([key, prob]) => ({
          key,
          label: CATEGORY_LABELS[key] ?? key,
          percent: Number((prob * 100).toFixed(1)),
          isTop: key === result.predicted_category,
        }))
        .sort((a, b) => b.percent - a.percent)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
          AI Waste Classifier
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Upload or Capture Waste Specimen
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
          Upload a JPG/PNG image or capture a live photo with your camera for immediate AI-powered
          waste segregation and disposal guidance.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-cherry-200 bg-cherry-50 px-4 py-3.5 text-sm text-cherry-900 dark:border-cherry-900/70 dark:bg-cherry-950/50 dark:text-cherry-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Upload / Camera Capture & Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Specimen Image Input
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  JPG, JPEG, PNG · Max 5 MB or live camera
                </p>
              </div>

              {/* Segmented Input Mode Switch */}
              <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => handleModeChange('upload')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    inputMode === 'upload'
                      ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
                  }`}
                >
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('camera')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    inputMode === 'camera'
                      ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Camera</span>
                </button>
              </div>
            </div>

            {previewUrl ? (
              <div className="mt-4">
                <div className="relative overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
                  <img
                    src={previewUrl}
                    alt="Selected waste specimen preview"
                    className="h-72 w-full object-contain bg-zinc-100 dark:bg-zinc-950"
                  />
                  <button
                    type="button"
                    onClick={clearSelection}
                    aria-label="Remove selected image"
                    className="absolute right-3 top-3 rounded-lg border border-zinc-200 bg-white/95 p-1.5 text-zinc-700 hover:text-cherry-600 dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200 dark:hover:text-cherry-400 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="truncate font-medium text-zinc-800 dark:text-zinc-200 max-w-[240px]">
                    {selectedFile?.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : ''}
                  </span>
                </div>
              </div>
            ) : inputMode === 'camera' ? (
              <div className="mt-4">
                <div className="relative flex h-72 w-full items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                  />
                  {cameraStarting && (
                    <div className="flex flex-col items-center gap-2 text-xs text-zinc-300">
                      <Loader2 className="h-6 w-6 animate-spin text-cherry-400" aria-hidden="true" />
                      <span>Initializing camera...</span>
                    </div>
                  )}
                  {!cameraStarting && !cameraActive && (
                    <div className="flex flex-col items-center gap-3 px-6 text-center">
                      <Camera className="h-8 w-8 text-zinc-500" aria-hidden="true" />
                      <p className="text-xs text-zinc-400">
                        Camera preview is inactive.
                      </p>
                      <button
                        type="button"
                        onClick={() => void startCameraStream(facingMode)}
                        className="rounded-lg bg-cherry-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cherry-700"
                      >
                        Enable Camera
                      </button>
                    </div>
                  )}
                  {cameraActive && (
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      aria-label="Switch camera lens"
                      title="Switch camera"
                      className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900/85 px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Flip</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`mt-4 flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  dragActive
                    ? 'border-cherry-600 bg-cherry-50/60 dark:border-cherry-500 dark:bg-cherry-950/40'
                    : 'border-zinc-300 bg-zinc-50/70 hover:border-cherry-400 hover:bg-cherry-50/30 dark:border-zinc-700 dark:bg-zinc-950/60 dark:hover:border-cherry-600 dark:hover:bg-cherry-950/20'
                }`}
              >
                <UploadCloud className="h-10 w-10 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Drag & drop waste image here
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  or click to browse files from your device
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              onChange={onInputChange}
              className="hidden"
            />

            <div className="mt-5 flex items-center gap-3">
              {inputMode === 'camera' && !previewUrl ? (
                <button
                  type="button"
                  onClick={handleCaptureAndClassify}
                  disabled={!cameraActive || loading || cameraStarting}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-cherry-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{loading ? 'Analyzing Photo...' : 'Capture & Classify'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleClassify}
                    disabled={!selectedFile || loading}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-cherry-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{loading ? 'Analyzing Specimen...' : 'Classify Waste'}</span>
                  </button>
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={clearSelection}
                      disabled={loading}
                      className="rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      {inputMode === 'camera' ? 'Retake' : 'Reset'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Prediction Results */}
        <div className="lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50/50 p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
              <Recycle className="h-10 w-10 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
              <h2 className="mt-4 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Awaiting Waste Classification
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-zinc-600 dark:text-zinc-300">
                Upload an image or capture a photo with your camera to run vision inference,
                inspect the six-class probability distribution, and save the record to your history.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-6 dark:border-zinc-800 dark:bg-zinc-900">
              {/* Top Prediction Summary */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <span>Predicted Category</span>
                    <span aria-hidden="true">·</span>
                    <span>Saved to History #{result.id}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                      {CATEGORY_LABELS[result.predicted_category]}
                    </h2>
                    {result.predicted_category === 'trash' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Residual Stream
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-cherry-600 dark:text-cherry-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Recyclable Stream
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
                    {result.material_notes}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Model Confidence
                  </div>
                  <div className="mt-1 font-mono text-3xl font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                    {(result.confidence_score * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Class Probability Chart */}
              <div>
                <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Class Probability Distribution
                </h3>
                <div className="mt-3 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={probabilityData}
                      layout="vertical"
                      margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke={isDark ? '#27272a' : '#f4f4f5'}
                      />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#71717a' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={100}
                        tick={{ fontSize: 12, fill: isDark ? '#e4e4e7' : '#27272a' }}
                      />
                      <Tooltip
                        formatter={(value: unknown) => [`${value}%`, 'Probability']}
                        contentStyle={{
                          borderRadius: '8px',
                          backgroundColor: isDark ? '#18181b' : '#ffffff',
                          border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                          color: isDark ? '#fafafa' : '#18181b',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="percent" radius={[0, 4, 4, 0]} barSize={18}>
                        {probabilityData.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={
                              entry.isTop
                                ? isDark
                                  ? '#F33253'
                                  : '#D2042D'
                                : isDark
                                ? '#3f3f46'
                                : '#D4D4D8'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Disposal Recommendation */}
              <div className="border-t border-zinc-200 pt-5 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Disposal & Segregation Guidance
                  </h3>
                  {result.category_details?.bin_label && (
                    <span className="font-mono text-xs font-medium text-cherry-600 dark:text-cherry-400">
                      {result.category_details.bin_label}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                  {result.recommendation_text}
                </p>
                {result.category_details?.disposal_instructions && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {result.category_details.disposal_instructions}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
