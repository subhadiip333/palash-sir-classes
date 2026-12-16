-- Increment note download count atomically
CREATE OR REPLACE FUNCTION public.increment_note_download(p_note_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE public.notes
    SET download_count = download_count + 1
    WHERE id = p_note_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
