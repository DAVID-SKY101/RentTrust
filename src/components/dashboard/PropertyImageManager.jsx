import { ImagePlus, Star, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'

export default function PropertyImageManager() {
  const [photos, setPhotos] = useState([])

  function handleFiles(event) {
    const files = Array.from(event.target.files || [])
    const additions = files.map((file, index) => ({
      id: `${file.name}-${file.lastModified}-${index}`,
      name: file.name,
      url: URL.createObjectURL(file),
      primary: photos.length === 0 && index === 0,
    }))
    setPhotos((current) => [...current, ...additions])
  }

  function setPrimary(id) {
    setPhotos((current) => current.map((photo) => ({ ...photo, primary: photo.id === id })))
  }

  function removePhoto(id) {
    setPhotos((current) => {
      const remaining = current.filter((photo) => photo.id !== id)
      if (remaining.length && !remaining.some((photo) => photo.primary)) {
        return remaining.map((photo, index) => ({ ...photo, primary: index === 0 }))
      }

      return remaining
    })
  }

  function replacePhoto(id, file) {
    if (!file) return
    setPhotos((current) => current.map((photo) => (
      photo.id === id ? { ...photo, name: file.name, url: URL.createObjectURL(file) } : photo
    )))
  }

  return (
    <div className="image-manager">
      <label className="image-upload">
        <input type="file" accept="image/*" multiple onChange={handleFiles} />
        <Upload size={20} /><strong>Add property photographs</strong><span>JPEG or PNG · Select multiple files</span>
      </label>
      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((photo) => (
            <article key={photo.id}>
              <img src={photo.url} alt={photo.name} />
              {photo.primary && <span className="primary-photo"><Star size={12} fill="currentColor" /> Cover</span>}
              <div className="photo-actions">
                <button onClick={() => setPrimary(photo.id)} disabled={photo.primary}><Star size={14} /> Primary</button>
                <label className="replace-photo">
                  <input type="file" accept="image/*" onChange={(event) => replacePhoto(photo.id, event.target.files?.[0])} />
                  Replace
                </label>
                <button onClick={() => removePhoto(photo.id)} aria-label={`Remove ${photo.name}`}><Trash2 size={14} /></button>
              </div>
            </article>
          ))}
          <label className="photo-add"><input type="file" accept="image/*" multiple onChange={handleFiles} /><ImagePlus size={20} /><span>Add more</span></label>
        </div>
      )}
      <p className="storage-note">Preview only. Supabase Storage integration will be added in the next development stage.</p>
    </div>
  )
}
