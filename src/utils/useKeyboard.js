import { useState, useEffect } from 'react';

// Custom hook to manage keyboard input
export function useKeyboard() {
    const [keys, setKeys] = useState({});

    useEffect(() => {
        const handleKeyDown = (e) => {
            // Prevent zooming/scrolling on spacebar
            if (e.code === 'Space') {
                e.preventDefault();
            }
            setKeys((prev) => ({ ...prev, [e.code]: true }));
        };
        const handleKeyUp = (e) => setKeys((prev) => ({ ...prev, [e.code]: false }));

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    return keys;
}
