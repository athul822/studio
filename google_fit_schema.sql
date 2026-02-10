-- Create table to store Google Fit OAuth tokens
CREATE TABLE IF NOT EXISTS public.google_fit_tokens (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expiry_date BIGINT NOT NULL,
    scope TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for google_fit_tokens
ALTER TABLE public.google_fit_tokens ENABLE ROW LEVEL SECURITY;

-- Create policies for google_fit_tokens
CREATE POLICY "Users can view their own tokens"
    ON public.google_fit_tokens FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tokens"
    ON public.google_fit_tokens FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tokens"
    ON public.google_fit_tokens FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tokens"
    ON public.google_fit_tokens FOR DELETE
    USING (auth.uid() = user_id);

-- Create table to store fitness data
CREATE TABLE IF NOT EXISTS public.fitness_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    date DATE NOT NULL,
    step_count INTEGER DEFAULT 0,
    calories_burned FLOAT DEFAULT 0,
    distance_meters FLOAT DEFAULT 0,
    move_minutes INTEGER DEFAULT 0,
    heart_points FLOAT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, date)
);

-- Enable RLS for fitness_data
ALTER TABLE public.fitness_data ENABLE ROW LEVEL SECURITY;

-- Create policies for fitness_data
CREATE POLICY "Users can view their own fitness data"
    ON public.fitness_data FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own fitness data"
    ON public.fitness_data FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own fitness data"
    ON public.fitness_data FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own fitness data"
    ON public.fitness_data FOR DELETE
    USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_google_fit_tokens_updated_at
    BEFORE UPDATE ON public.google_fit_tokens
    FOR EACH ROW
    EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_fitness_data_updated_at
    BEFORE UPDATE ON public.fitness_data
    FOR EACH ROW
    EXECUTE PROCEDURE update_updated_at_column();
