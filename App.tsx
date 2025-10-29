
import React, { useState, useCallback, useRef, useMemo } from 'react';
import { AppState, UploadedFile, GeneratedAd } from './types';
import { generateAdImage } from './services/geminiService';
import { FileUpload } from './components/FileUpload';
import { GeneratedAdCard } from './components/GeneratedAdCard';

// SVG Icons defined as components
const FurnitureIcon: React.FC<{className: string}> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={props.className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6-4h.01M12 12h.01M15 12h.01M12 9h.01M15 9h.01M9 9h.01M9 12h.01M12 15h.01M15 15h.01" />
    </svg>
);

const TemplateIcon: React.FC<{className: string}> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={props.className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l-1-1m-6 0l-1 1" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
);

const App: React.FC = () => {
    const [appState, setAppState] = useState<AppState>('uploading');
    const [furnitureImages, setFurnitureImages] = useState<UploadedFile[]>([]);
    const [templateImage, setTemplateImage] = useState<UploadedFile | null>(null);
    const [generatedAds, setGeneratedAds] = useState<GeneratedAd[]>([]);
    const [error, setError] = useState<string | null>(null);
    const abortControllers = useRef<Record<string, AbortController>>({});

    const handleTemplateFileChange = (files: UploadedFile[]) => {
        setTemplateImage(files[0] || null);
    };

    const isGenerateButtonEnabled = furnitureImages.length > 0 && templateImage !== null;

    const downloadImage = (imageUrl: string, originalFileName: string) => {
        const a = document.createElement('a');
        a.href = imageUrl;
        const nameWithoutExtension = originalFileName.split('.').slice(0, -1).join('.');
        a.download = `${nameWithoutExtension}_ad.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const updateAdState = (id: string, updates: Partial<GeneratedAd>) => {
        setGeneratedAds(prev => prev.map(ad => ad.id === id ? { ...ad, ...updates } : ad));
    };
    
    const runGeneration = useCallback(async (furnitureItem: UploadedFile) => {
        if (!templateImage) return;

        const controller = new AbortController();
        abortControllers.current[furnitureItem.id] = controller;

        updateAdState(furnitureItem.id, { status: 'pending', generatedImageURL: null, errorMessage: null });

        try {
            const base64Data = await generateAdImage(furnitureItem, templateImage, controller.signal);
            const imageUrl = `data:image/png;base64,${base64Data}`;
            updateAdState(furnitureItem.id, { status: 'success', generatedImageURL: imageUrl });
        } catch (err: any) {
             if (err.name === 'AbortError') {
                console.log(`Generation for ${furnitureItem.id} cancelled.`);
                updateAdState(furnitureItem.id, { status: 'cancelled' });
            } else {
                console.error(`Generation failed for ${furnitureItem.file.name}:`, err);
                updateAdState(furnitureItem.id, { status: 'error', errorMessage: err.message });
            }
        } finally {
            delete abortControllers.current[furnitureItem.id];
        }
    }, [templateImage]);

    const handleGenerateAds = useCallback(async (isRegeneration = false) => {
        if (!isGenerateButtonEnabled) {
            setError('Please upload furniture images and a template.');
            return;
        }

        setAppState('generating');
        
        const initialAds = furnitureImages.map(item => ({
            id: item.id,
            originalFurnitureFile: item.file,
            generatedImageURL: null,
            status: 'pending' as const,
            errorMessage: null,
        }));
        setGeneratedAds(initialAds);
        
        await Promise.allSettled(furnitureImages.map(runGeneration));
        setAppState('results');

    }, [isGenerateButtonEnabled, furnitureImages, runGeneration]);

    const handleRegenerateSingleAd = useCallback((id: string) => {
        const furnitureItem = furnitureImages.find(f => f.id === id);
        if(furnitureItem) {
            runGeneration(furnitureItem);
        }
    }, [furnitureImages, runGeneration]);

    const handleDownloadAll = () => {
        generatedAds.forEach(ad => {
            if (ad.status === 'success' && ad.generatedImageURL) {
                downloadImage(ad.generatedImageURL, ad.originalFurnitureFile.name);
            }
        });
    };
    
    const handleStartOver = () => {
        setFurnitureImages([]);
        setTemplateImage(null);
        setGeneratedAds([]);
        setAppState('uploading');
    };

    const handleCancelAll = () => {
        Object.values(abortControllers.current).forEach(controller => controller.abort());
        abortControllers.current = {};
    };

    const progress = useMemo(() => {
        const total = generatedAds.length;
        if (total === 0) return { text: '0/0 processed', isComplete: true };
        
        const doneCount = generatedAds.filter(ad => ad.status !== 'pending').length;
        const isComplete = doneCount === total;
        
        return {
            text: `${doneCount}/${total} processed`,
            isComplete
        };
    }, [generatedAds]);

    return (
        <div className="flex items-center justify-center min-h-screen p-4">
            <div className="container mx-auto max-w-5xl w-full bg-white rounded-xl shadow-2xl p-6 md:p-10">
                <header className="text-center mb-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-800">Furniture Ad Creator</h1>
                    <p className="text-lg text-gray-600 mt-2">Upload multiple furniture images and one template to generate new ads.</p>
                </header>
                
                <main>
                    {appState === 'uploading' && (
                        <>
                            <div className="grid md:grid-cols-2 gap-6 mb-8">
                                <FileUpload 
                                    id="furniture-upload"
                                    title="1. Upload Furniture(s)"
                                    description="Click or drag files here"
                                    isMultiple={true}
                                    uploadedFiles={furnitureImages}
                                    onFilesChange={setFurnitureImages}
                                    Icon={FurnitureIcon}
                                />
                                <FileUpload 
                                    id="template-upload"
                                    title="2. Upload Template"
                                    description="Click or drag a file here"
                                    isMultiple={false}
                                    uploadedFiles={templateImage ? [templateImage] : []}
                                    onFilesChange={handleTemplateFileChange}
                                    Icon={TemplateIcon}
                                />
                            </div>
                            <div className="text-center">
                                <button 
                                    onClick={() => handleGenerateAds()}
                                    disabled={!isGenerateButtonEnabled}
                                    className="w-full md:w-1/2 bg-indigo-600 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:bg-indigo-700 transition duration-300 transform hover:-translate-y-0.5 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
                                >
                                    Generate Ads
                                </button>
                            </div>
                        </>
                    )}

                    {(appState === 'generating' || appState === 'results') && (
                         <div className="text-center">
                            <h2 className="text-2xl font-semibold mb-4 text-gray-700">Your New Ads</h2>
                            
                            {!progress.isComplete && (
                                <div className="flex flex-col justify-center items-center h-24">
                                    <div className="border-4 border-gray-200 border-t-indigo-600 rounded-full w-12 h-12 animate-spin mb-4"></div>
                                    <p className="text-gray-600">Generating your images...</p>
                                    <p className="text-sm text-gray-500 mt-2">{progress.text}</p>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                                {generatedAds.map(ad => (
                                    <GeneratedAdCard 
                                        key={ad.id}
                                        ad={ad}
                                        onDownload={() => ad.generatedImageURL && downloadImage(ad.generatedImageURL, ad.originalFurnitureFile.name)}
                                        onRegenerate={handleRegenerateSingleAd}
                                    />
                                ))}
                            </div>

                            <div className="mt-8 flex flex-col md:flex-row justify-center items-center gap-4">
                               {progress.isComplete ? (
                                    <>
                                        <button onClick={handleDownloadAll} className="bg-green-600 text-white font-medium py-2 px-5 rounded-lg hover:bg-green-700 transition duration-300 w-full md:w-auto">
                                            Download All
                                        </button>
                                        <button onClick={() => handleGenerateAds(true)} className="bg-blue-600 text-white font-medium py-2 px-5 rounded-lg hover:bg-blue-700 transition duration-300 w-full md:w-auto">
                                            Regenerate All
                                        </button>
                                        <button onClick={handleStartOver} className="bg-gray-600 text-white font-medium py-2 px-5 rounded-lg hover:bg-gray-700 transition duration-300 w-full md:w-auto">
                                            Start Over
                                        </button>
                                    </>
                               ) : (
                                    <button onClick={handleCancelAll} className="bg-red-600 text-white font-medium py-2 px-5 rounded-lg hover:bg-red-700 transition duration-300 w-full md:w-auto">
                                        Cancel All
                                    </button>
                               )}
                            </div>
                         </div>
                    )}
                </main>
            </div>
            {error && (
                 <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md text-center">
                        <h3 className="text-xl font-semibold text-red-600 mb-4">Error</h3>
                        <p className="text-gray-700 mb-6">{error}</p>
                        <button onClick={() => setError(null)} className="bg-indigo-600 text-white py-2 px-6 rounded-lg hover:bg-indigo-700 transition">
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;
