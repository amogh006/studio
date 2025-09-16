import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ detail: 'No file provided' }, { status: 400 });
    }
    
    const backendApiUrl = 'https://j5xuxjhkdpp9wg-8000.proxy.runpod.net/convert-ppt/';

    const response = await fetch(backendApiUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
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
