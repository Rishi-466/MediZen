
import { createClient } from '@supabase/supabase-js';

/**
 * --- ADVANCED PHARMACY SCHEMA (16 FIELDS) ---
 * Run this in your Supabase SQL Editor:
 * 
 * CREATE TABLE IF NOT EXISTS public.inventory_stock (
 *   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
 *   medicine_name TEXT NOT NULL,
 *   generic_name TEXT,
 *   brand TEXT,
 *   category TEXT,
 *   dosage_form TEXT,
 *   strength TEXT,
 *   batch_no TEXT NOT NULL,
 *   quantity INTEGER DEFAULT 0,
 *   price NUMERIC DEFAULT 0,
 *   discount_percent NUMERIC DEFAULT 0,
 *   final_price NUMERIC DEFAULT 0,
 *   expiry_date TEXT,
 *   is_fast_moving BOOLEAN DEFAULT false,
 *   prescription_required BOOLEAN DEFAULT false,
 *   reorder_level INTEGER DEFAULT 10,
 *   owner_token TEXT NOT NULL,
 *   created_at TIMESTAMPTZ DEFAULT NOW(),
 *   CONSTRAINT unique_batch_per_owner UNIQUE (batch_no, owner_token)
 * );
 * 
 * -- FIX FOR DUPLICATES ERROR (Using ROW_NUMBER instead of MIN(uuid))
 * DELETE FROM public.inventory_stock a
 * USING (
 *   SELECT id, ROW_NUMBER() OVER (PARTITION BY batch_no, owner_token ORDER BY created_at DESC) as row_num
 *   FROM public.inventory_stock
 * ) b
 * WHERE a.id = b.id AND b.row_num > 1;
 */

const supabaseUrl = 'https://zpkyjsvpahckjgkqhdej.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpwa3lqc3ZwYWhja2pna3FoZGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYwNzM2NTAsImV4cCI6MjA4MTY0OTY1MH0.zXVceexOmDJhbJzfErgs6fio3UMNykvFwIZKV1z-GVQ';

export const supabase = createClient(supabaseUrl, supabaseKey);
