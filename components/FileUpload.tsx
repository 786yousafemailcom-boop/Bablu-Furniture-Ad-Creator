
import React, { useState, useCallback } from 'react';
import { UploadedFile } from '../types';

interface FileUploadProps {
  id: string;
  title: string;
  description: string;
  isMultiple: boolean;
  uploadedFiles: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  Icon: React.FC<{ className: string }>;
}

const FurniturePreviewItem: React.FC<{ file: UploadedFile; onRemove: (id: string) => void }> = ({ file, onRemove }) => (
    <div className="relative w-full pt-[100%] bg-gray-200 rounded-md overflow-hidden">
      <img src={`data:${file.mimeType};base64,${file.base64}`} alt={file.file.name} className="absolute top-0 left-0 w-full h-full object-contain" />
      <button
        onClick={(e) => {
            e.stopPropagation();
            onRemove(file.id);
        }}
        className="absolute top-1 right-1 bg-red-600/70 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold hover:bg-red-600 z-10"
        title="Remove image"
      >
        &times;
      </button>
    </div>
);

export const FileUpload: React.FC<FileUploadProps> = ({ id, title, description, isMultiple, uploadedFiles, onFilesChange, Icon }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleFiles = useCallback(async (files: FileList | null) => {
        if (!files || files.length === 0) return;
    
        const newUploadedFiles: UploadedFile[] = [];
        for (const file of Array.from(files)) {
            if (!file.type.startsWith('image/')) continue;
    
            const reader = new FileReader();
            const promise = new Promise<UploadedFile>((resolve, reject) => {
                reader.onload = (e) => {
                    const dataUrl = e.target?.result as string;
                    const mimeType = dataUrl.split(',')[0].split(':')[1].split(';')[0];
                    const base64Data = dataUrl.split(',')[1];
                    resolve({
                        id: crypto.randomUUID(),
                        file,
                        base64: base64Data,
                        mimeType,
                    });
                };
                reader.onerror = (error) => reject(error);
            });
            reader.readAsDataURL(file);
            newUploadedFiles.push(await promise);
        }

        if (isMultiple) {
            onFilesChange([...uploadedFiles, ...newUploadedFiles]);
        } else {
            onFilesChange(newUploadedFiles.slice(0, 1));
        }
    }, [isMultiple, onFilesChange, uploadedFiles]);

    const handleRemove = (fileId: string) => {
        onFilesChange(uploadedFiles.filter(f => f.id !== fileId));
    };
    
    const dragDropHandlers = {
        onDragEnter: (e: React.DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
        },
        onDragLeave: (e: React.DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
        },
        onDragOver: (e: React.DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
        },
        onDrop: (e: React.DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
        },
    };

    const hasFiles = uploadedFiles.length > 0;
    const labelClasses = `flex flex-col items-center justify-center w-full h-full min-h-[300px] border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
        isDragging ? 'border-indigo-600 bg-indigo-50' : 'border-gray-300 hover:border-indigo-500 hover:bg-gray-50'
    }`;

    return (
        <div>
            <h2 className="text-xl font-semibold mb-3 text-center text-gray-700">{title}</h2>
            <div className={!isMultiple && hasFiles ? '' : 'p-4 bg-white rounded-lg'}>
                <label htmlFor={id} {...dragDropHandlers} className={labelClasses}>
                    {!hasFiles && (
                        <div className="text-center text-gray-500">
                            <Icon className="w-12 h-12 mx-auto mb-2" />
                            <span className="font-medium">{description}</span>
                        </div>
                    )}
                    {isMultiple && hasFiles && (
                        <div className="w-full h-full max-h-[266px] overflow-y-auto p-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                           {uploadedFiles.map(file => (
                               <FurniturePreviewItem key={file.id} file={file} onRemove={handleRemove} />
                           ))}
                        </div>
                    )}
                    {!isMultiple && hasFiles && (
                        <div className="relative w-full h-full p-2">
                             <img src={`data:${uploadedFiles[0].mimeType};base64,${uploadedFiles[0].base64}`} alt="Template Preview" className="w-full h-full max-h-[280px] object-contain rounded-md" />
                             <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleRemove(uploadedFiles[0].id);
                                }}
                                className="absolute top-3 right-3 bg-red-600/70 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold hover:bg-red-600 z-10"
                                title="Remove image"
                             >&times;</button>
                        </div>
                    )}
                </label>
            </div>
            <input type="file" id={id} accept="image/*" multiple={isMultiple} className="hidden" onChange={e => handleFiles(e.target.files)} />
        </div>
    );
};
