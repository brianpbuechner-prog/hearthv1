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

    // Free tier limit (bumped high for dev; tweak as needed)
    const { count } = await supabaseAdmin
      .from('issues')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if ((count ?? 0) >= 50) {
      return NextResponse.json(
        {
          error: 'Free tier limit reached',
          code: 'LIMIT_REACHED',
        },
        { status: 402 }
      );
    }

    // Default values (used if AI fails)
    let aiTitle =
      description.length > 50
        ? description.slice(0, 47) + '...'
        : description;
    let aiCategory = 'other';
    let aiSeverity = 'unknown';
    let aiSummary = description;

    try {
      // Build AI message content (text + optional image)
      const content: any[] = [
        {
          type: 'text',
          text: `
You are helping a homeowner understand a home maintenance issue.

User's description:
"${description}"

If an image is provided, use it ONLY to refine the diagnosis, not as the sole source.

Respond ONLY with a valid JSON object containing:

{
  "title": string, // short, max 8 words
  "category": "plumbing" | "electrical" | "hvac" | "appliance" | "structural" | "other",
  "severity": "low" | "moderate" | "high" | "critical",
  "overview": string, // 1–2 sentence explanation of what's likely going on
  "can_i_do_it_myself": string, // honest guidance for homeowners
  "difficulty_label": "very easy" | "easy" | "medium" | "hard" | "very hard",
  "difficulty_scale": number, // integer 1–5
  "estimated_time": string, // e.g. "30–60 minutes", "half a day"
  "cost_estimate": string, // e.g. "$80–$250 in most homes"
  "risk_if_ignored": string,
  "recommended_next_steps": string
}

Important:
- Safety first. Recommend pros for gas, electrical, major leaks, structural concerns.
- Be clear, calm, and empowering.
- Cost estimates should be general ranges, not guarantees.
- Assume US homeowners with average DIY skills unless otherwise implied.
          `,
        },
      ];

      if (imageUrl) {
        content.push({
          type: 'image_url',
          image_url: { url: imageUrl },
        });
      }

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content }],
        response_format: { type: 'json_object' },
      });

      const raw = completion.choices[0].message.content ?? '{}';
      let parsed: any = {};

      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        console.error('JSON parse error:', err, 'raw:', raw);
      }

      // Fill fields if AI provided them
      if (parsed.title) aiTitle = parsed.title;
      if (parsed.category) aiCategory = parsed.category;
      if (parsed.severity) aiSeverity = parsed.severity;

      // Build combined multi-section summary that the UI will render as sections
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

      if (parsed.estimated_time) {
        sections.push(`Estimated time:\n${parsed.estimated_time}`);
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

      const combined = sections.join('\n\n');
      if (combined.trim().length > 0) {
        aiSummary = combined;
      }
    } catch (aiError) {
      console.error('AI error (fallback triggered):', aiError);
      // falls back to basic fields
    }

    // Insert issue
    const { error: insertError } = await supabaseAdmin
      .from('issues')
      .insert({
        user_id: userId,
        title: aiTitle,
        description: aiSummary,
        category: aiCategory,
        severity: aiSeverity,
        image_url: imageUrl,
      });

    if (insertError) {
      console.error('Insert error:', insertError);
      return NextResponse.json(
        { error: 'Database error while creating issue' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Route error:', err);
    return NextResponse.json(
      { error: 'Server error in /api/issues/create' },
      { status: 500 }
    );
  }
}
