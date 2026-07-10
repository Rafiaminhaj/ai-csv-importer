import { NextRequest, NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import { CRMLead, CRMStatus, DataSource } from '@/types/crm';

const BATCH_SIZE = 25;

// Heuristic fallback function to map columns locally if OpenAI quota is exceeded
function fallbackHeuristicMapping(rawRecords: any[]): CRMLead[] {
  return rawRecords.map(row => {
    let email = '';
    let mobile = '';
    let name = '';
    let city = '';
    let company = '';
    let notes = '';
    let created_at = '';

    // Convert row values to lowercase for keyword search
    const rowString = JSON.stringify(row).toLowerCase();

    // Smart data source matching based on row keywords
    let data_source: DataSource = '';
    if (rowString.includes('meridian') || rowString.includes('tower')) {
      data_source = 'meridian_tower';
    } else if (rowString.includes('eden') || rowString.includes('park')) {
      data_source = 'eden_park';
    } else if (rowString.includes('sarjapur')) {
      data_source = 'sarjapur_plots';
    } else if (rowString.includes('varah') || rowString.includes('swamy')) {
      data_source = 'varah_swamy';
    } else if (rowString.includes('demand')) {
      data_source = 'leads_on_demand';
    }

    // Smart status matching
    let crm_status: CRMStatus = 'GOOD_LEAD_FOLLOW_UP';
    if (rowString.includes('bad') || rowString.includes('junk')) {
      crm_status = 'BAD_LEAD';
    } else if (rowString.includes('not connect') || rowString.includes('busy') || rowString.includes('no answer')) {
      crm_status = 'DID_NOT_CONNECT';
    } else if (rowString.includes('sale') || rowString.includes('deal') || rowString.includes('won') || rowString.includes('done')) {
      crm_status = 'SALE_DONE';
    }

    Object.entries(row).forEach(([key, val]) => {
      const k = key.toLowerCase();
      const v = String(val || '').trim();
      if (!v) return;

      // Extract created_at from date or signup columns
      if (k.includes('date') || k.includes('signup') || k.includes('created') || k.includes('time')) {
        const d = new Date(v);
        if (!isNaN(d.getTime())) {
          created_at = d.toISOString();
        }
      }

      // Extract emails
      if (k.includes('email') || k.includes('mail') || v.includes('@')) {
        if (!email) {
          const parts = v.split(/[;;,]/);
          email = parts[0].trim();
          if (parts.length > 1) {
            notes += `Additional emails: ${parts.slice(1).join(', ')}; `;
          }
        } else {
          notes += `Additional email: ${v}; `;
        }
      } 
      // Extract mobile numbers
      else if (k.includes('phone') || k.includes('mobile') || k.includes('contact') || /^\+?\d{7,15}$/.test(v.replace(/[\s-()]/g, ''))) {
        const cleanVal = v.replace(/[\s-()]/g, '');
        if (!mobile) {
          if (cleanVal.startsWith('+')) {
            mobile = cleanVal.substring(3);
          } else {
            mobile = cleanVal;
          }
        } else {
          notes += `Additional phone: ${v}; `;
        }
      } 
      // Extract names
      else if (k.includes('name') || k.includes('person') || k.includes('lead')) {
        if (!name) name = v;
      } 
      // Extract locations
      else if (k.includes('city') || k.includes('location')) {
        if (!city) city = v;
      } 
      // Extract company
      else if (k.includes('company') || k.includes('org')) {
        if (!company) company = v;
      } 
      // Extract notes/descriptions/property details
      else if (k.includes('note') || k.includes('remark') || k.includes('description') || k.includes('interest') || k.includes('property')) {
        notes += `${v}; `;
      }
    });

    return {
      created_at: created_at || new Date().toISOString(),
      name: name || 'Unknown Lead',
      email,
      country_code: '+91',
      mobile_without_country_code: mobile,
      company: company || '',
      city: city || '',
      state: '',
      country: '',
      lead_owner: 'System Auto-Assign',
      crm_status,
      crm_note: notes.trim(),
      data_source,
      possession_time: '',
      description: 'Imported via local heuristic fallback.'
    };
  });
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: 'API Error: OPENAI_API_KEY is not configured on the server.',
        },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.leads || !Array.isArray(body.leads)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid request: Must provide an array of lead records.',
        },
        { status: 400 }
      );
    }

    const rawRecords = body.leads;
    const openai = new OpenAI({ apiKey });

    const imported: CRMLead[] = [];
    const skipped: { record: any; reason: string }[] = [];

    const batches: any[][] = [];
    for (let i = 0; i < rawRecords.length; i += BATCH_SIZE) {
      batches.push(rawRecords.slice(i, i + BATCH_SIZE));
    }

    for (let b = 0; b < batches.length; b++) {
      const currentBatch = batches[b];
      const batchStartIndex = b * BATCH_SIZE;

      try {
        const systemPrompt = `You are an expert AI Data Engineering assistant specializing in CRM lead mapping.
Your task is to take a JSON array of raw lead records (with arbitrary column headers) and map each record to a fixed CRM Lead schema.

For each record in the input list, map its data to the following fields:
- created_at: A date string formatted as ISO 8601 (YYYY-MM-DDTHH:mm:ssZ) or YYYY-MM-DD, parseable by JavaScript's \`new Date()\`. If missing or invalid, default to "${new Date().toISOString()}".
- name: The full name of the lead. Combine first name and last name if they are in separate columns.
- email: The primary email address of the lead. If multiple emails exist in a row, extract the first one.
- country_code: The phone country code (e.g. +91, +1, +44). Default to empty if not found.
- mobile_without_country_code: The mobile number without the country code prefix. Clean any spaces, hyphens, or parentheses. If multiple mobile numbers exist, extract the first one.
- company: The company or organization name.
- city: The city.
- state: The state or province.
- country: The country.
- lead_owner: The name of the salesperson or owner.
- crm_status: Must be exactly one of: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE. If the status in the row doesn't match any, choose the closest or leave blank.
- crm_note: General notes. If multiple emails or phone numbers exist in the row, append the extra ones here (e.g., "Additional email: test2@example.com").
- data_source: Must be exactly one of: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots. Leave blank if unsure.
- possession_time: The possession time or interest timeline.
- description: General description or remarks.

Constraints & Formatting Rules:
1. Return a JSON object with a single key "mapped_leads" containing an array of the mapped records.
2. For each mapped record, include an "index" field indicating the 0-based index of the record in the input batch.
3. Be highly accurate. Do not invent details; only map what is available.`;

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Map the following raw lead records:\n${JSON.stringify(currentBatch)}` }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.1,
        });

        const responseText = response.choices[0]?.message?.content;
        if (!responseText) {
          throw new Error('Empty response from OpenAI');
        }

        const parsedResponse = JSON.parse(responseText);
        const mappedLeadsList = parsedResponse.mapped_leads;

        if (!Array.isArray(mappedLeadsList)) {
          throw new Error('Response format invalid: "mapped_leads" is not an array.');
        }

        const resultsByIndex: Record<number, any> = {};
        mappedLeadsList.forEach((item: any) => {
          if (typeof item.index === 'number') {
            resultsByIndex[item.index] = item;
          }
        });

        for (let i = 0; i < currentBatch.length; i++) {
          const originalRecord = currentBatch[i];
          const mappedRecord = resultsByIndex[i];

          if (!mappedRecord) {
            skipped.push({
              record: originalRecord,
              reason: 'AI skipped or failed to map this specific row.',
            });
            continue;
          }

          const email = (mappedRecord.email || '').trim();
          const mobile = (mappedRecord.mobile_without_country_code || '').trim();

          if (!email && !mobile) {
            skipped.push({
              record: originalRecord,
              reason: 'Validation Error: Lead has neither a valid email nor a mobile number.',
            });
            continue;
          }

          const validStatuses = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];
          const crm_status: CRMStatus = validStatuses.includes(mappedRecord.crm_status)
            ? mappedRecord.crm_status
            : '';

          const validSources = ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'];
          const data_source: DataSource = validSources.includes(mappedRecord.data_source)
            ? mappedRecord.data_source
            : '';

          let created_at = mappedRecord.created_at || new Date().toISOString();
          try {
            if (isNaN(new Date(created_at).getTime())) {
              created_at = new Date().toISOString();
            }
          } catch {
            created_at = new Date().toISOString();
          }

          imported.push({
            created_at,
            name: mappedRecord.name || '',
            email,
            country_code: mappedRecord.country_code || '',
            mobile_without_country_code: mobile,
            company: mappedRecord.company || '',
            city: mappedRecord.city || '',
            state: mappedRecord.state || '',
            country: mappedRecord.country || '',
            lead_owner: mappedRecord.lead_owner || '',
            crm_status,
            crm_note: mappedRecord.crm_note || '',
            data_source,
            possession_time: mappedRecord.possession_time || '',
            description: mappedRecord.description || '',
          });
        }
      } catch (batchError: any) {
        console.error(`Error processing batch starting at index ${batchStartIndex}:`, batchError);
        
        const isQuotaError = 
          batchError.message?.toLowerCase().includes('quota') || 
          batchError.message?.toLowerCase().includes('limit') || 
          batchError.message?.toLowerCase().includes('429') || 
          batchError.status === 429;

        if (isQuotaError) {
          console.warn("OpenAI Quota Limit Exceeded. Falling back to local heuristic mapping.");
          
          const fallbackLeads = fallbackHeuristicMapping(currentBatch);
          fallbackLeads.forEach((lead, idx) => {
            const originalRecord = currentBatch[idx];
            if (!lead.email && !lead.mobile_without_country_code) {
              skipped.push({
                record: originalRecord,
                reason: 'Validation Error: Lead has neither a valid email nor a mobile number.',
              });
            } else {
              imported.push(lead);
            }
          });
        } else {
          currentBatch.forEach((record) => {
            skipped.push({
              record,
              reason: `Batch Processing Failure: ${batchError.message || 'API or Parse Error'}`,
            });
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Import complete. Imported ${imported.length} leads, skipped ${skipped.length} records.`,
      imported,
      skipped,
      total_imported: imported.length,
      total_skipped: skipped.length,
    });
  } catch (error: any) {
    console.error('Fatal API Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: `A fatal error occurred: ${error.message || 'Unknown error'}`,
      },
      { status: 500 }
    );
  }
}
