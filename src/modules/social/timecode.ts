export function parseTimecode(text: string) {
   return text.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0);
}

export function formatTimecode(time: number) {
   const hours = Math.floor(time / 3600);
   const minutes = Math.floor((time % 3600) / 60);
   const seconds = String(Math.floor(time % 60)).padStart(2, '0');
   return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
