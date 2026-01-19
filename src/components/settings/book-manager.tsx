"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    PlusCircle,
    Book as BookIcon,
    Trash2,
    Edit,
    Loader2,
    CheckCircle2,
    BookOpen
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { getBooks, addBook, updateBook, deleteBook, getBookNotes } from "@/lib/supabase/books";
import type { Book } from "@/lib/types";
import { format } from "date-fns";

export function BookManager() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [books, setBooks] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [editingBook, setEditingBook] = useState<Book | null>(null);
    const [selectedBook, setSelectedBook] = useState<Book | null>(null);
    const [bookNotes, setBookNotes] = useState<any[]>([]);
    const [loadingNotes, setLoadingNotes] = useState(false);

    const [formData, setFormData] = useState({
        title: "",
        author: "",
        total_pages: 0,
        current_page: 0,
        status: "reading" as Book['status'],
    });

    useEffect(() => {
        if (user) {
            getBooks(user.id).then(data => {
                setBooks(data);
                setLoading(false);
            });
        }
    }, [user]);

    const handleOpenAdd = () => {
        setEditingBook(null);
        setFormData({
            title: "",
            author: "",
            total_pages: 0,
            current_page: 0,
            status: "reading",
        });
        setOpen(true);
    };

    const handleOpenEdit = (e: React.MouseEvent, book: Book) => {
        e.stopPropagation();
        setEditingBook(book);
        setFormData({
            title: book.title,
            author: book.author || "",
            total_pages: book.total_pages,
            current_page: book.current_page,
            status: book.status,
        });
        setOpen(true);
    };

    const handleViewDetails = async (book: Book) => {
        setSelectedBook(book);
        setLoadingNotes(true);
        try {
            const notes = await getBookNotes(book.id);
            setBookNotes(notes);
        } catch (error) {
            console.error("Error loading book notes:", error);
        } finally {
            setLoadingNotes(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        try {
            if (editingBook) {
                await updateBook(user.id, editingBook.id, formData);
                setBooks(prev => prev.map(b => b.id === editingBook.id ? { ...b, ...formData } : b));
                toast({ title: "Book Updated", description: "Successfully updated " + formData.title });
            } else {
                const id = await addBook(user.id, formData);
                const newBook: Book = {
                    id,
                    user_id: user.id,
                    ...formData,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                };
                setBooks(prev => [newBook, ...prev]);
                toast({ title: "Book Added", description: "Successfully added " + formData.title });
            }
            setOpen(false);
        } catch (error) {
            toast({ title: "Error", description: "Something went wrong.", variant: "destructive" });
        }
    };

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (!user) return;
        try {
            await deleteBook(user.id, id);
            setBooks(prev => prev.filter(b => b.id !== id));
            toast({ title: "Book Deleted", description: "Successfully removed the book." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to delete book.", variant: "destructive" });
        }
    };

    if (loading) return null;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <BookIcon className="h-5 w-5 text-primary" />
                        Book Library
                    </CardTitle>
                    <CardDescription>Manage books you're reading or want to read.</CardDescription>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" onClick={handleOpenAdd}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Book
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingBook ? "Edit Book" : "Add New Book"}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label>Book Title</Label>
                                <Input
                                    required
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="e.g. The Great Gatsby"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Author</Label>
                                <Input
                                    value={formData.author}
                                    onChange={e => setFormData({ ...formData, author: e.target.value })}
                                    placeholder="e.g. F. Scott Fitzgerald"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Total Pages</Label>
                                    <Input
                                        type="number"
                                        required
                                        min={1}
                                        value={formData.total_pages}
                                        onChange={e => setFormData({ ...formData, total_pages: parseInt(e.target.value) || 0 })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Current Page</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={formData.total_pages}
                                        value={formData.current_page}
                                        onChange={e => setFormData({ ...formData, current_page: parseInt(e.target.value) || 0 })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={formData.status}
                                    onValueChange={(val: any) => setFormData({ ...formData, status: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="reading">Currently Reading</SelectItem>
                                        <SelectItem value="want_to_read">Want to Read</SelectItem>
                                        <SelectItem value="finished">Finished</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <DialogFooter>
                                <Button type="submit">{editingBook ? "Save Changes" : "Add Book"}</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {books.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                            <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-20" />
                            <p>Your library is empty.</p>
                        </div>
                    ) : (
                        books.map(book => {
                            const progress = Math.round((book.current_page / book.total_pages) * 100) || 0;
                            return (
                                <div
                                    key={book.id}
                                    className="border rounded-lg p-4 space-y-3 cursor-pointer hover:bg-muted/50 transition-colors group"
                                    onClick={() => handleViewDetails(book)}
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-semibold group-hover:text-primary transition-colors">{book.title}</h4>
                                                <Badge variant={book.status === 'finished' ? 'secondary' : 'outline'}>
                                                    {book.status.replace(/_/g, ' ')}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{book.author || "Unknown Author"}</p>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => handleOpenEdit(e, book)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => handleDelete(e, book.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="flex justify-between text-xs">
                                            <span>{book.current_page} / {book.total_pages} pages</span>
                                            <span className="font-medium">{progress}%</span>
                                        </div>
                                        <Progress value={progress} className="h-1.5" />
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Details Dialog */}
                <Dialog open={!!selectedBook} onOpenChange={(open) => !open && setSelectedBook(null)}>
                    <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0">
                        {selectedBook && (
                            <>
                                <DialogHeader className="p-6 pb-4 border-b">
                                    <div className="flex flex-col gap-1">
                                        <DialogTitle className="text-2xl">{selectedBook.title}</DialogTitle>
                                        <p className="text-muted-foreground">{selectedBook.author}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <Badge variant={selectedBook.status === 'finished' ? 'secondary' : 'default'}>
                                                {selectedBook.status.replace(/_/g, ' ')}
                                            </Badge>
                                            <span className="text-xs text-muted-foreground">
                                                Added {format(new Date(selectedBook.created_at), 'MMM d, yyyy')}
                                            </span>
                                            {selectedBook.finished_at && (
                                                <span className="text-xs text-green-600 font-medium">
                                                    Finished {format(new Date(selectedBook.finished_at), 'MMM d, yyyy')}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </DialogHeader>
                                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <div className="p-3 bg-muted rounded-lg text-center">
                                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Pages</p>
                                            <p className="text-xl font-bold">{selectedBook.total_pages}</p>
                                        </div>
                                        <div className="p-3 bg-muted rounded-lg text-center">
                                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Read</p>
                                            <p className="text-xl font-bold">{selectedBook.current_page}</p>
                                        </div>
                                        <div className="p-3 bg-muted rounded-lg text-center">
                                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Goal Progress</p>
                                            <p className="text-xl font-bold">{Math.round((selectedBook.current_page / selectedBook.total_pages) * 100)}%</p>
                                        </div>
                                        <div className="p-3 bg-muted rounded-lg text-center">
                                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Left</p>
                                            <p className="text-xl font-bold">{Math.max(0, selectedBook.total_pages - selectedBook.current_page)}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="font-semibold flex items-center gap-2">
                                            <BookOpen className="h-4 w-4" />
                                            Reading Notes
                                        </h3>

                                        {loadingNotes ? (
                                            <div className="flex justify-center p-8">
                                                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                            </div>
                                        ) : bookNotes.length === 0 ? (
                                            <div className="text-center py-8 p-4 border border-dashed rounded-lg text-muted-foreground text-sm">
                                                No notes found for this book yet.
                                                <p className="text-[10px]">Notes are added during your daily check-ins.</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                {bookNotes.map((note) => (
                                                    <div key={note.id} className="border rounded-lg p-4 space-y-2 relative overflow-hidden group">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs font-bold text-primary">
                                                                    {format(new Date(note.date || note.created_at), 'MMM d')}
                                                                </span>
                                                                {note.metadata?.start_page !== undefined && note.metadata?.end_page !== undefined && (
                                                                    <Badge variant="outline" className="text-[10px]">
                                                                        p. {note.metadata.start_page} → {note.metadata.end_page}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] text-muted-foreground">
                                                                {format(new Date(note.created_at), 'h:mm a')}
                                                            </span>
                                                        </div>
                                                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{note.note}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <DialogFooter className="p-4 border-t sm:justify-start">
                                    <Button variant="outline" onClick={() => setSelectedBook(null)}>Close</Button>
                                </DialogFooter>
                            </>
                        )}
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}
