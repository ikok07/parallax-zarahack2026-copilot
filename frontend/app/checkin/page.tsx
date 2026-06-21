import { redirect } from 'next/navigation';

// Check-in is now handled by the modal in the layout.
// This redirect ensures direct URL access still works.
export default function CheckinPage() {
    redirect('/dashboard');
}
