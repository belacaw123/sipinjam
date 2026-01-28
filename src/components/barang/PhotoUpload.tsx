/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { Upload, X, Loader2, ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { supabase } from '@/integration/supabase/client'

interface PhotoUploadProps {
    value: string | null
    onChange: (url: string | null) => void
    barangId?: string
}

export function PhotoUpload({ value, onChange, barangId }: PhotoUploadProps) {
    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        // Validasi tipe file
        if (!file.type.startsWith('image/')) {
            toast.error('File harus berupa gambar')
            return
        }

        // Validasi ukuran (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Ukuran file maksimal 5MB')
            return
        }

        setUploading(true)

        try {
            const fileExt = file.name.split('.').pop()
            const fileName = `${barangId ?? crypto.randomUUID()}-${Date.now()}.${fileExt}`
            const filePath = `items/${fileName}`

            const { error: uploadError } = await supabase.storage
                .from('barang-photos')
                .upload(filePath, file, { upsert: true })

            if (uploadError) throw uploadError

            const { data } = supabase.storage
                .from('barang-photos')
                .getPublicUrl(filePath)

            onChange(data.publicUrl)

            toast.success('Foto berhasil diupload')
        } catch (error: any) {
            console.error('Upload error:', error)
            toast.error(error.message || 'Gagal mengupload foto')
        } finally {
            setUploading(false)
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
    }

    const handleRemove = async () => {
        if (!value) return

        try {
            const urlParts = value.split('/barang-photos/')
            if (urlParts.length > 1) {
                await supabase.storage
                    .from('barang-photos')
                    .remove([urlParts[1]])
            }

            onChange(null)
            toast.success('Foto dihapus')
        } catch (error) {
            console.error('Remove error:', error)
            toast.error('Gagal menghapus foto')
        }
    }

    return (
        <div className="space-y-3">
            {value ? (
                <div className="relative group">
                    <img
                        src={value}
                        alt="Preview"
                        className="w-full h-40 object-cover rounded-lg border"
                    />
                    <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={handleRemove}
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            ) : (
                <div
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                        'w-full h-40 border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors',
                        'hover:border-primary hover:bg-primary/5',
                        uploading && 'pointer-events-none opacity-50'
                    )}
                >
                    {uploading ? (
                        <>
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">Mengupload...</span>
                        </>
                    ) : (
                        <>
                            <ImageIcon className="h-8 w-8 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">
                                Klik untuk upload foto
                            </span>
                            <span className="text-xs text-muted-foreground">
                                Max 5MB (JPG, PNG, WebP)
                            </span>
                        </>
                    )}
                </div>
            )}

            <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
                disabled={uploading}
            />

            {!value && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                >
                    {uploading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Mengupload...
                        </>
                    ) : (
                        <>
                            <Upload className="mr-2 h-4 w-4" />
                            Pilih Foto
                        </>
                    )}
                </Button>
            )}
        </div>
    )
}
