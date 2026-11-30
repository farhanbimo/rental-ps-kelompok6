import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://gicolwpzxtlnsgikcoqd.supabase.co'
const supabaseAnonKey = 'sb_publishable_rYPdM1pOQZVG2PUqEeqEBA_GqmSQFWF'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)