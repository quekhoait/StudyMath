import { Dialog, DialogContent } from '@/components/ui/dialog'

interface ImagePreviewDialogProps {
  imageUrl: string | null
  onClose: () => void
}

export function ImagePreviewDialog({ imageUrl, onClose }: ImagePreviewDialogProps) {
  return (
    <Dialog open={!!imageUrl} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[95vh] p-2 flex flex-col items-center justify-center">
        {imageUrl && (
          <img
            src={imageUrl}
            alt="Ảnh phóng to"
            className="max-h-[85vh] w-auto rounded-lg object-contain"
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
