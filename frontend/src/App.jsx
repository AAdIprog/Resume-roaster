import { useState } from 'react'
import './index.css'

function App() {
  const [file, setFile] = useState(null)
  const [roast, setRoast] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError('')
      setRoast('')
    }
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please pick a file first, genius.')
      return
    }

    setLoading(true)
    setError('')
    setRoast('')

    const formData = new FormData()
    formData.append('resume', file)

    // Use environment variable for production, fallback to localhost for development
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001'
    console.log('Attempting to roast at:', `${apiUrl}/roast`);

    try {
      const response = await fetch(`${apiUrl}/roast`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (response.ok) {
        setRoast(data.roast)
      } else {
        setError(data.error || 'Something went wrong while destroying your dreams.')
      }
    } catch (err) {
      setError('Connection failed. Is the backend even awake?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <h1>Resume Roaster 🔥</h1>
      <p className="subtitle">Upload your resume and let AI humble you.</p>

      <div className="upload-section">
        <label className="upload-area">
          <span className="upload-icon">📁</span>
          <span>{file ? 'Selected:' : 'Drop your resume (PDF/Image) here'}</span>
          {file && <div className="file-name">{file.name}</div>}
          <input
            type="file"
            className="file-input"
            accept=".pdf,image/*"
            onChange={handleFileChange}
          />
        </label>
      </div>

      {error && <div className="error">{error}</div>}

      <button
        className="btn"
        onClick={handleUpload}
        disabled={loading || !file}
      >
        {loading ? 'Analyzing your failures...' : 'Roast Me!'}
      </button>

      {loading && <div className="loading-spinner"></div>}

      {roast && (
        <div className="roast-result">
          <h3>The Verdict:</h3>
          <p>{roast}</p>
        </div>
      )}
    </div>
  )
}

export default App
