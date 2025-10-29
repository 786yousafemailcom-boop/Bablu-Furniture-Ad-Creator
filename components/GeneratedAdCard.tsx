
import React from 'react';
import { GeneratedAd } from '../types';

interface GeneratedAdCardProps {
    ad: GeneratedAd;
    onDownload: (id: string) => void;
    onRegenerate: (id: string) => void;
}

const Loader: React.FC = () => (
  <div className="border-4 border-gray-200 border-t-indigo-600 rounded-full w-10 h-10 animate-spin"></div>
);

export const GeneratedAdCard: React.FC<GeneratedAdCardProps> = ({ ad, onDownload, onRegenerate }) => {
    return (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-between min-h-[300px]">
            <p className="font-medium text-gray-700 mb-2 truncate w-full px-2 text-center" title={ad.originalFurnitureFile.name}>
                {ad.originalFurnitureFile.name}
            </p>
            <div className="flex-grow flex items-center justify-center w-full h-full my-2">
                {ad.status === 'pending' && <Loader />}
                {ad.status === 'success' && ad.generatedImageURL && (
                    <img className="max-w-full max-h-48 object-contain" src={ad.generatedImageURL} alt={`Generated ad for ${ad.originalFurnitureFile.name}`} />
                )}
                {ad.status === 'error' && (
                    <p className="text-red-500 text-sm text-center p-2 break-all">{`Error: ${ad.errorMessage?.substring(0, 100) || 'Unknown error'}...`}</p>
                )}
                 {ad.status === 'cancelled' && (
                    <p className="text-gray-500 text-sm">Cancelled</p>
                )}
            </div>
            {ad.status === 'success' && (
                <div className="flex gap-2 mt-4">
                    <button
                        onClick={() => onDownload(ad.id)}
                        className="bg-green-600 text-white text-sm font-medium py-1.5 px-4 rounded-md hover:bg-green-700 transition"
                    >
                        Download
                    </button>
                    <button
                        onClick={() => onRegenerate(ad.id)}
                        className="bg-blue-600 text-white text-sm font-medium py-1.5 px-4 rounded-md hover:bg-blue-700 transition"
                    >
                        Regenerate
                    </button>
                </div>
            )}
        </div>
    );
};
