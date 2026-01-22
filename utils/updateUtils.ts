
export const performSoftwareUpdate = async (branch: 'UAT' | 'production') => {
    try {
        const response = await fetch('/.netlify/functions/update', {
            method: 'POST',
            body: JSON.stringify({ branch }),
        });
        if (!response.ok) {
            throw new Error('Failed to trigger update');
        }
        alert('Software update initiated. The application will restart shortly.');
    } catch (error) {
        console.error("Software Update Failed:", error);
        alert("Software update failed. Please check console.");
    }
};
