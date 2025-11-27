import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { provider, userId } = await req.json();

    if (!userId || !provider) {
      return NextResponse.json(
        { error: 'Missing userId or provider' },
        { status: 400 }
      );
    }

    const { name, category, phone, website, address, rating } = provider;

    if (!name) {
      return NextResponse.json(
        { error: 'Provider name is required' },
        { status: 400 }
      );
    }

    // 1) Upsert provider into service_providers
    const { data: providerRow, error: providerError } = await supabaseAdmin
      .from('service_providers')
      .upsert(
        {
          name,
          category: category ?? null,
          phone: phone ?? null,
          website: website ?? null,
          address: address ?? null,
          rating: rating ?? null,
        },
        {
          onConflict: 'name', // assumes name is unique or part of a unique index
        }
      )
      .select()
      .single();

    if (providerError || !providerRow) {
      console.error('Provider upsert error:', providerError);
      return NextResponse.json(
        { error: 'Failed to save provider record' },
        { status: 500 }
      );
    }

    // 2) Link provider to this user in user_service_providers
    const { error: linkError } = await supabaseAdmin
      .from('user_service_providers')
      .upsert(
        {
          user_id: userId,
          provider_id: providerRow.id,
        },
        {
          onConflict: 'user_id,provider_id', // assumes a unique index on (user_id, provider_id)
        }
      );

    if (linkError) {
      console.error('User-provider link error:', linkError);
      return NextResponse.json(
        { error: 'Failed to link provider to user' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: any) {
    console.error('Unexpected error in /api/providers/save:', err);
    return NextResponse.json(
      { error: 'Unexpected error saving provider' },
      { status: 500 }
    );
  }
}
