import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function POST(req: NextRequest) {
  try {
    const { description, userId, imageUrl } = await req.json();

    if (!description || !userId) {
      return NextResponse.json(
        { error: 'Missing description or user', code: 'BAD_REQUEST' },
        { status: 400 }
      );
    }

    // 🔒 Free tier limit (you can tweak or disable this while testing)
    const { count, error: countError } = await supabaseAdmin
      .from('issues')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (countError) {
      console.error('Count error', countError);
    } else if ((count ?? 0) >= 50) {
      // you previously upped or removed this; adjust as needed
      return NextResponse.json(
        {
          error: 'Free tier limit reached',
          code: 'LIMIT_REACHED',
        },
        { status: 402 }
      );
    }

    // Default values in case AI fails
    let aiTitle =
      description.length > 50
        ? description.slice(0, 47) + '...'
        : description;
    let aiCategory = 'other';
    let aiSeverity = 'unknown';
    let aiSummary = description;

    try {
      // Build the message content (text + optional image)
      const content: any[] = [
        {
          type: 'text',
          text: `You are helping a homeowner understand a home maintenance issue.

User's description:
"${description}"

If an image is provided, use it ONLY to refine your diagnosis, not as the sole source.

You MUST respond with a single **valid JSON object** (no extra text) with these fields:

{
  "title": string, // short, max 8 words
  "category": "plumbing" | "electrical" | "hvac" | "appliance" | "structural" | "other",
  "severity": "low" | "moderate" | "high" | "critical",
  "overview": string, // 1–2 sentence plain-English explanation of what's likely going on
  "can_i_do_it_myself": string, // friendly explanation answering: Can I do this myself? Include when DIY is reasonable vs when to call a pro.
  "difficulty_label": "very easy" | "easy" | "medium" | "hard" | "very hard",
  "difficulty_scale": number, // integer 1–5 (1 = very easy, 5 = very hard)
  "cost_estimate": string, // rough homeowner-friendly range, e.g. "$100–$300 for most homes in the US"
  "risk_if_ignored": string, // what might realistically happen if they ignore it
  "recommended_next_steps": string // concrete, step-by-step guidance: what to check, simple safe things they can do, and when to call a professional
}

Important:
- Be conservative about safety. If there is any realistic electrical, gas, flood, or structural risk, clearly recommend contacting a licensed professional.
- Cost estimates should be approximate, not guarantees.
- Write in a reassuring, empowering tone. The goal is to help the homeowner feel informed and capable.`,
        },
      ];

      if (imageUrl) {
        content.push({
          type: 'image_url',
          image_url: {
            url: imageUrl,
          },
        });
      }

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content,
          },
        ],
        response_format: { type: 'json_object' },
      });

      const raw = completion.choices[0].message.content ?? '{}';
      let parsed: any = {};
      try {
        parsed = JSON.parse(raw);
      } catch (jsonErr) {
        console.error('JSON parse error', jsonErr, 'raw:', raw);
      }

      if (parsed.title) aiTitle = parsed.title;
      if (parsed.category) aiCategory = parsed.category;
      if (parsed.severity) aiSeverity = parsed.severity;

      // Build a rich, multi-part summary from the fields we got back
      const sections: string[] = [];

      if (parsed.overview) {
        sections.push(`Overview:\n${parsed.overview}`);
      }

      if (parsed.can_i_do_it_myself) {
        sections.push(
          `Can I do this myself?\n${parsed.can_i_do_it_myself}`
        );
      }

      if (parsed.difficulty_label || parsed.difficulty_scale) {
        const label = parsed.difficulty_label || 'unknown';
        const scale =
          typeof parsed.difficulty_scale === 'number'
            ? parsed.difficulty_scale
            : '–';
        sections.push(
          `Difficulty:\n${label} (about ${scale}/5 for a typical homeowner)`
        );
      }

      if (parsed.cost_estimate) {
        sections.push(`Estimated cost:\n${parsed.cost_estimate}`);
      }

      if (parsed.risk_if_ignored) {
        sections.push(`Risk if ignored:\n${parsed.risk_if_ignored}`);
      }

      if (parsed.recommended_next_steps) {
        sections.push(
          `Recommended next steps:\n${parsed.recommended_next_steps}`
        );
      }

      const joined = sections.join('\n\n');
      if (joined.trim().length > 0) {
        aiSummary = joined;
      }
    } catch (aiError) {
      console.error('AI error, falling back to basic fields', aiError);
      // keep defaults
    }

    const { error: insertError } = await supabaseAdmin.from('issues').insert({
      user_id: userId,
      title: aiTitle,
      description: aiSummary,
      category: aiCategory,
      severity: aiSeverity,
      image_url: imageUrl,
    });

    if (insertError) {
      console.error('Insert error', insertError);
      return NextResponse.json(
        { error: 'Database error while creating issue' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Route error', err);
    return NextResponse.json(
      { error: 'Server error in /api/issues/create' },
      { status: 500 }
    );
  }
}
