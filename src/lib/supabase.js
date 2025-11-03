import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Validate environment variables
if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables!')
  console.error('VITE_SUPABASE_URL:', supabaseUrl ? '✓ Set' : '✗ Missing')
  console.error('VITE_SUPABASE_ANON_KEY:', supabaseKey ? '✓ Set' : '✗ Missing')
  console.error('\nPlease set the required environment variables in Vercel:')
  console.error('1. Go to your Vercel project settings')
  console.error('2. Navigate to Environment Variables')
  console.error('3. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
  console.error('4. Redeploy your application')
  throw new Error('Missing required Supabase environment variables. Check console for details.')
}

export const supabase = createClient(supabaseUrl, supabaseKey)
