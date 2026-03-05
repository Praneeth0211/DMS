
import api, { handleApiError } from './api';
import { useAuthStore } from '../store/authStore';

export interface DoctorDocument {
  _id: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  fileType: 'degree' | 'license' | 'certificate' | 'other';
  description?: string;
  uploadedAt: string;
  uploadedBy: {
    _id: string;
    name: string;
    email: string;
  };
  downloadUrl?: string;
  viewUrl?: string;
}

export interface Doctor {
  _id: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  documents: DoctorDocument[];
  documentsCount?: number;
  legacyFile?: {
    filename: string;
    originalName: string;
    mimetype: string;
    size: number;
    uploadedAt: string;
    uploadedBy: string;
  };
  city: string;
  state: {
    _id: string;
    name: string;
    code: string;
  };
  pincode: string;
  isActive: boolean;
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  updatedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DoctorFormData {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  city: string;
  state: string;
  pincode: string;
  isActive?: boolean;
  documents?: File[];
  fileTypes?: string[];
  descriptions?: string[];
  legacyFile?: File;
}

export interface DocumentFormData {
  file: File;
  fileType: 'degree' | 'license' | 'certificate' | 'other';
  description?: string;
}

const createFormDataRequest = async (
  url: string,
  data: DoctorFormData | FormData,
  method: 'POST' | 'PUT' = 'POST',
  onProgress?: (progress: number) => void
) => {
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const token = useAuthStore.getState().accessToken;

  return new Promise<any>((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          onProgress(progress);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve({ data: JSON.parse(xhr.responseText) });
        } catch {
          resolve({ data: xhr.responseText });
        }
      } else {
        const error = new Error(`HTTP ${xhr.status}: ${xhr.statusText}`);
        (error as any).response = { status: xhr.status };
        reject(error);
      }
    };

    xhr.onerror = () => reject(new Error('Network error'));
    xhr.open(method, `${API_BASE_URL}${url}`, true);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    let formData = new FormData();
    if (!(data instanceof FormData)) {
      Object.keys(data).forEach((key) => {
        const value = (data as any)[key];
        if (value) {
          if (key === 'documents') value.forEach((file: File) => formData.append('documents', file));
          else if (key === 'fileTypes') value.forEach((type: string) => formData.append('fileTypes', type));
          else if (key === 'descriptions') value.forEach((desc: string) => formData.append('descriptions', desc));
          else if (key === 'legacyFile' && value instanceof File) formData.append('legacyFile', value);
          else formData.append(key, value);
        }
      });
    } else formData = data;

    xhr.send(formData);
  });
};

const downloadFileWithAuth = async (filename: string, originalName?: string) => {
try{
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const token = useAuthStore.getState().accessToken;

  const response = await fetch(`${API_BASE_URL}/files/download/${filename}`, {
    method : 'GET',
    headers: { 
        "Authorization": `Bearer ${token}` },
  });

  if(!response.ok){
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = originalName || filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
 }catch(error){
      console.log('Download error:',error);
      throw error;
    }
};

const viewFileWithAuth = (filename: string) => {
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const token = useAuthStore.getState().accessToken;

  fetch(`${API_BASE_URL}/files/view/${filename}`, {
    method: 'GET',
    headers: {
         'Authorization': `Bearer ${token}` 
        },
  })
    .then((res) => { 
        if(!res.ok){
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.blob()
     })

    .then((blob) => {
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    })
    .catch((err) => {
      console.error('Error viewing file:', err);
      handleApiError(err);
    });
};

export const doctorsAPI = {
  getDoctors: async (params?: { page?: number; limit?: number; search?: string }) => {
    // const res = await api.get('/doctors', { params });
    // return res;
    try{
        console.log('Fetching Docters with params:',params);
        const res = await api.get('/doctors', { params });
        console.log('Docters API response:',res.data);
        return res;
    }catch(error){
        console.error('Error Fetching Docters:',error);
        throw error;

    }
  },

  getDoctor: async (id: string) =>{
    //  api.get(`/doctors/${id}`)
    try{
        console.log('Fetching Docters with ID:',id);
        const res = await api.get(`/doctors/${id}`);
        console.log('Docters API response:',res.data);
        return res;
    }catch(error){
        console.error('Error fetching hospital:',error)
        throw error;
    }
 },

  createDoctor: async (data: DoctorFormData, onProgress?: (p: number) => void) => {
    try {
        console.log('Creating docter with data:',data)
        
     
    if (data.documents?.length || data.legacyFile) {
      return await createFormDataRequest('/doctors', data, 'POST', onProgress);
    } else {
      const { documents, fileTypes, descriptions, legacyFile, ...pureData } = data;
      const res = await api.post('/doctors', pureData);
      console.log('create docter response:',res.data);
      return res;
    }
  } catch(error){
    console.error('Error creating docter:',error);
    throw error;
  }
  },


  updateDoctor: async (id: string, data: DoctorFormData, onProgress?: (p: number) => void) => {
    try{
        console.log('updating docter:',id,'with data',data);

    if (data.documents?.length || data.legacyFile) {
      return await createFormDataRequest(`/doctors/${id}`, data, 'PUT', onProgress);
    } else {
      const { documents, fileTypes, descriptions, legacyFile, ...pureData } = data;
      const res = await api.put(`/doctors/${id}`, pureData);
      console.log('updating docter response:',res.data);
      return res;
    }
  }catch(error){
    console.error('Error updating docter:',error);
    throw error;
  }
  },

  deleteDoctor: async (id: string) => {
    try {
        console.log('Deleting docter with ID:',id);
        const res = await api.delete(`/doctors/${id}`);
        console.log('Delete docter response:',res.data);
        return res;
    } catch (error) {
        console.error('Error deleting docter:',error);
        throw error;

    }  

},


  addDocument: async (doctorId: string, documentData: DocumentFormData, onProgress?: (p: number) => void) => {
    try {
        const formData = new FormData();
        formData.append('document', documentData.file);
        formData.append('fileType', documentData.fileType);
        if (documentData.description) {
          formData.append('descripition', documentData.description);
    }
    return await createFormDataRequest(`/doctors/${doctorId}/documents`, formData, 'POST', onProgress);
} 
    catch (error) {
         console.error('Error adding document:', error);
      throw error;
    } 
  },

updateDocument: async (doctorId: string, documentId: string, data: { fileType?: string; description?: string }) => {
    try {
        console.log('updating document:', documentId, 'for docter:',doctorId);
        const res = await api.put(`/doctors/${doctorId}/documents/${documentId}`, data);
        console.log('updating document response:',res.data);
        return res;
    } catch (error) {
         console.error('Error updating document:',error);
         throw error;
    }
},

  deleteDocument: async (doctorId: string, documentId: string) =>{
    try {
        console.log('Deleting  document :',documentId,'for docter:',doctorId);
        const res = await api.delete(`/doctors/${doctorId}/documents/${documentId}`);
        console.log('Delete document response:',res.data)
        return res;
    } catch (error) {
        console.error('Error deleting  document:',error)
        throw error;
    }
},

  deleteDoctorFile: async (id: string) => {
     try {
        const res = await api.delete(`/doctors/${id}/file`);
        console.log('Delete docter file response:',res.data);
        return res;
     } catch (error) {
        console.error('Error deleting docter file:',error)
        throw error;
     }
  },

  viewFile: (filename: string) => {
     try {
        viewFileWithAuth(filename);
     } catch (error) {
        console.error('Error viewing file:',error);
        handleApiError(error);
     }
  },

  downloadFile: async (filename: string, originalName?: string) => {
      try {
        await downloadFileWithAuth(filename, originalName);
      } catch (error) {
        console.error('Error downloading file:',error);
        handleApiError(error);
      }
  },

  getFileUrl: (filename: string, type: 'view' | 'download' = 'view') => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return `${API_BASE_URL}/files/${type}/${filename}`;
  },

};
