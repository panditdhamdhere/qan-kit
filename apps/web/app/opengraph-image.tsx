import { ImageResponse } from 'next/og';
import { kitVersion } from '../lib/release';

export const alt = 'qan-kit deploys to QAN testnet without the Docker command';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#f6f6f6',
          color: '#232841',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 32, fontWeight: 650 }}>
          <div style={{ width: 22, height: 22, background: '#00a6d4', borderRadius: 6 }} />
          qan-kit
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
          <div style={{ fontSize: 68, fontWeight: 600, letterSpacing: -2, lineHeight: 1 }}>
            Deploy a contract without writing the Docker command.
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#007fa3' }}>{`testnet · chain 1121 · ${kitVersion()}`}</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
