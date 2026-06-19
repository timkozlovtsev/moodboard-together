import React, { useRef } from 'react';
import type { ToolType } from '../types';

interface ToolbarProps {
    currentTool: ToolType;
    setTool: (tool: ToolType) => void;
    onImageUpload: (base64: string, width: number, height: number) => void;
}

export const Toolbar = ({ currentTool, setTool, onImageUpload }: ToolbarProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImageToolClick = (): void => {
        setTool('image');
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();

            reader.onload = (event) => {
                const base64Str = event.target?.result as string;
                const img = new Image();

                img.onload = () => {
                    onImageUpload(base64Str, img.width, img.height);
                };

                img.src = base64Str;
            };

            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const btnStyle = (tool: ToolType): React.CSSProperties => ({
        padding: '8px 14px',
        cursor: 'pointer',
        borderRadius: '6px',
        border: '1px solid #ccc',
        background: currentTool === tool ? '#007ece' : '#fff',
        color: currentTool === tool ? '#fff' : '#333',
        fontWeight: 'bold',
    });

    return (
        <div style={{ display: 'flex', gap: '10px', background: '#f8f9fa', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', alignItems: 'center' }}>
            <button style={btnStyle('pan')} onClick={() => setTool('pan')}>Панорамирование</button>
            <button style={btnStyle('select')} onClick={() => setTool('select')}>Выделение</button>
            <button style={btnStyle('rect')} onClick={() => setTool('rect')}>Прямоугольник</button>
            <button style={btnStyle('text')} onClick={() => setTool('text')}>Текст</button>
            <button style={btnStyle('image')} onClick={handleImageToolClick}>Изображение</button>

            <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />
        </div>
    );
}
