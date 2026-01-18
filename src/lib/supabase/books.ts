import { createClient } from './client';
import type { Book } from '@/lib/types';
import { goalsService } from './goals';

export async function getBooks(userId: string): Promise<Book[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('books')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching books:', error);
        return [];
    }

    return (data || []) as Book[];
}

export async function addBook(userId: string, book: Partial<Book>): Promise<string> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('books')
        .insert({
            user_id: userId,
            ...book,
            current_page: book.current_page || 0,
            status: book.status || 'reading',
        })
        .select()
        .single();

    if (error) {
        console.error('Error adding book:', error);
        throw error;
    }

    await goalsService.syncConnectedGoals(userId, { type: 'books' });

    return data.id;
}

export async function updateBook(userId: string, bookId: string, updates: Partial<Book>): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase
        .from('books')
        .update({
            ...updates,
            updated_at: new Date().toISOString(),
        })
        .eq('id', bookId)
        .eq('user_id', userId);

    if (error) {
        console.error('Error updating book:', error);
        throw error;
    }

    await goalsService.syncConnectedGoals(userId, { type: 'books' });
}

export async function deleteBook(userId: string, bookId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase
        .from('books')
        .delete()
        .eq('id', bookId)
        .eq('user_id', userId);

    if (error) {
        console.error('Error deleting book:', error);
        throw error;
    }
}
