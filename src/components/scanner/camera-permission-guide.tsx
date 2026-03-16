// FILE: src/components/scanner/camera-permission-guide.tsx
import { AlertCircle } from 'lucide-react'

export function CameraPermissionGuide() {
  return (
    <div className="p-4 bg-muted/50 rounded-lg border border-border">
      <div className="flex gap-3">
        <AlertCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
        <div className="text-sm">
          <h3 className="font-semibold mb-2">Camera Access Required</h3>
          <p className="text-muted-foreground mb-3">
            To scan barcodes, please allow camera access when prompted.
          </p>
          
          <details className="text-muted-foreground">
            <summary className="cursor-pointer font-medium mb-2">
              How to enable camera access
            </summary>
            <div className="space-y-2 pl-4">
              <div>
                <strong>Chrome/Edge:</strong>
                <p>Click the camera icon in the address bar → Allow</p>
              </div>
              <div>
                <strong>Safari:</strong>
                <p>Settings → Safari → Camera → Allow</p>
              </div>
              <div>
                <strong>Firefox:</strong>
                <p>Click the camera icon in the address bar → Allow</p>
              </div>
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}
