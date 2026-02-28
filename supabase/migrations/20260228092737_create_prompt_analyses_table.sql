/*
  # PromptShield Database Schema
  
  ## Overview
  This migration creates the core database structure for the PromptShield AI Prompt Injection Detection System.
  
  ## New Tables
  
  ### `prompt_analyses`
  Stores all prompt analysis results with security threat detection data.
  
  **Columns:**
  - `id` (uuid, primary key) - Unique identifier for each analysis
  - `user_id` (uuid, foreign key) - References auth.users, the user who submitted the prompt
  - `prompt_text` (text) - The actual prompt text that was analyzed
  - `risk_score` (integer) - Calculated risk score (0-100)
  - `risk_category` (text) - Classification: 'SAFE', 'SUSPICIOUS', or 'HIGH_RISK'
  - `threats` (jsonb) - Array of detected threat types and details
  - `recommendations` (text) - Security recommendations based on analysis
  - `created_at` (timestamptz) - When the analysis was performed
  
  ## Security
  
  ### Row Level Security (RLS)
  - **Enabled on all tables** - Default deny all access
  - **Users can only view their own analyses** - SELECT policy checks user_id = auth.uid()
  - **Users can create their own analyses** - INSERT policy checks user_id = auth.uid()
  - **Users can delete their own analyses** - DELETE policy checks user_id = auth.uid()
  - **No updates allowed** - Analysis records are immutable for audit purposes
  
  ## Indexes
  - Index on `user_id` for fast user-specific queries
  - Index on `risk_category` for filtering by risk level
  - Index on `created_at` for chronological sorting
*/

-- Create prompt_analyses table
CREATE TABLE IF NOT EXISTS prompt_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  prompt_text text NOT NULL,
  risk_score integer NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_category text NOT NULL CHECK (risk_category IN ('SAFE', 'SUSPICIOUS', 'HIGH_RISK')),
  threats jsonb DEFAULT '[]'::jsonb,
  recommendations text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE prompt_analyses ENABLE ROW LEVEL SECURITY;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_prompt_analyses_user_id ON prompt_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_prompt_analyses_risk_category ON prompt_analyses(risk_category);
CREATE INDEX IF NOT EXISTS idx_prompt_analyses_created_at ON prompt_analyses(created_at DESC);

-- RLS Policies

-- Users can view their own analyses
CREATE POLICY "Users can view own analyses"
  ON prompt_analyses
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can create their own analyses
CREATE POLICY "Users can create own analyses"
  ON prompt_analyses
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own analyses
CREATE POLICY "Users can delete own analyses"
  ON prompt_analyses
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);