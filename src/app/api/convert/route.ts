import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const incomingFormData = await request.formData();
    const file = incomingFormData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ detail: 'No file provided' }, { status: 400 });
    }
    
    // Reconstruct FormData to be sent to the external service
    const outgoingFormData = new FormData();
    outgoingFormData.append('file', file);

    const backendApiUrl = 'https://j5xuxjhkdpp9wg-8000.proxy.runpod.net/convert-ppt/';

    const response = await fetch(backendApiUrl, {
      method: 'POST',
      body: outgoingFormData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: 'Failed to parse error response from backend' }));
      return NextResponse.json(
        { detail: errorData.detail || 'Failed to convert presentation' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
    
  } catch (error) {
    console.error('Proxy error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ detail: `Proxy error: ${errorMessage}` }, { status: 500 });
  }
}
