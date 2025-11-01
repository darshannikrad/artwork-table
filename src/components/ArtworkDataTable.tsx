import { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

// Type definitions
interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

interface ApiResponse {
  data: Artwork[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    total_pages: number;
    current_page: number;
  };
}

export default function ArtworkDataTable() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const rowsPerPage = 12;
  
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const [deselectedRowIds, setDeselectedRowIds] = useState<Set<number>>(new Set());
  
  const [showOverlay, setShowOverlay] = useState<boolean>(false);
  const [selectCount, setSelectCount] = useState<string>('');
  const overlayRef = useRef<HTMLDivElement>(null);
  
  const totalPages = Math.ceil(totalRecords / rowsPerPage);

  const fetchArtworks = async (pageNum: number): Promise<void> => {
    setLoading(true);
    
    try {
      const response = await fetch(
        `https://api.artic.edu/api/v1/artworks?page=${pageNum}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch artworks');
      }
      
      const data: ApiResponse = await response.json();
      setArtworks(data.data);
      setTotalRecords(data.pagination.total);
      
    } catch (error) {
      console.error('Error fetching artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArtworks(page);
  }, [page]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (overlayRef.current && !overlayRef.current.contains(event.target as Node)) {
        setShowOverlay(false);
      }
    };

    if (showOverlay) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showOverlay]);

  const isRowSelected = (artworkId: number): boolean => {
    if (deselectedRowIds.has(artworkId)) {
      return false;
    }
    return selectedRowIds.has(artworkId);
  };

  const handleRowSelect = (artworkId: number): void => {
    const newSelectedIds = new Set(selectedRowIds);
    const newDeselectedIds = new Set(deselectedRowIds);
    
    if (isRowSelected(artworkId)) {
      newSelectedIds.delete(artworkId);
      newDeselectedIds.add(artworkId);
    } else {
      newSelectedIds.add(artworkId);
      newDeselectedIds.delete(artworkId);
    }
    
    setSelectedRowIds(newSelectedIds);
    setDeselectedRowIds(newDeselectedIds);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const newSelectedIds = new Set(selectedRowIds);
    const newDeselectedIds = new Set(deselectedRowIds);
    
    if (e.target.checked) {
      artworks.forEach(artwork => {
        newSelectedIds.add(artwork.id);
        newDeselectedIds.delete(artwork.id);
      });
    } else {
      artworks.forEach(artwork => {
        newSelectedIds.delete(artwork.id);
        newDeselectedIds.add(artwork.id);
      });
    }
    
    setSelectedRowIds(newSelectedIds);
    setDeselectedRowIds(newDeselectedIds);
  };

  const isAllCurrentPageSelected = (): boolean => {
    if (artworks.length === 0) return false;
    return artworks.every(artwork => isRowSelected(artwork.id));
  };

  const handleSelectByCount = async (): Promise<void> => {
    const count = parseInt(selectCount);
    
    if (!count || count <= 0) {
      alert('Please enter a valid number');
      return;
    }

    const newSelectedIds = new Set<number>();
    const newDeselectedIds = new Set<number>();
    let collected = 0;
    let currentPage = 1;

    while (collected < count) {
      try {
        const response = await fetch(
          `https://api.artic.edu/api/v1/artworks?page=${currentPage}`
        );
        const data: ApiResponse = await response.json();
        
        const needed = count - collected;
        const toSelect = data.data.slice(0, needed);
        
        toSelect.forEach(artwork => {
          newSelectedIds.add(artwork.id);
          collected++;
        });
        
        if (toSelect.length < needed && data.data.length < rowsPerPage) {
          break;
        }
        
        currentPage++;
        
      } catch (error) {
        console.error('Error fetching artworks for bulk selection:', error);
        break;
      }
    }

    setSelectedRowIds(newSelectedIds);
    setDeselectedRowIds(newDeselectedIds);
    setShowOverlay(false);
    setSelectCount('');
  };

  const getSelectedCount = (): number => {
    return selectedRowIds.size;
  };

  return (
    <>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .btn-hover:hover:not(:disabled) {
          background-color: #f3f4f6;
        }
        
        .page-btn-active {
          background-color: #2563eb;
          color: white;
          border-color: #2563eb;
        }
        
        .page-btn-active:hover {
          background-color: #1d4ed8;
        }
        
        .row-hover:hover {
          background-color: #f3f4f6;
        }
        
        .chevron-hover:hover {
          color: #111827;
        }
        
        .overlay-btn:hover:not(:disabled) {
          background-color: #1d4ed8;
        }
        
        .overlay-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
      
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#f9fafb',
        padding: '2rem',
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
        }}>
          {/* Header */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h1 style={{
              fontSize: '1.875rem',
              fontWeight: 'bold',
              color: '#111827',
              marginBottom: '0.5rem',
            }}>
              Artwork Collection
            </h1>
            <p style={{
              color: '#6b7280',
              fontSize: '0.875rem',
            }}>
              Selected: <span style={{ fontWeight: '600', color: '#2563eb' }}>{getSelectedCount()}</span> rows
            </p>
          </div>

          {/* Table Container */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
            overflow: 'hidden',
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
              }}>
                {/* Table Header */}
                <thead>
                  <tr style={{
                    backgroundColor: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                  }}>
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      width: '60px',
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}>
                        <input
                          type="checkbox"
                          checked={isAllCurrentPageSelected()}
                          onChange={handleSelectAll}
                          disabled={loading}
                          style={{
                            width: '1rem',
                            height: '1rem',
                            cursor: loading ? 'not allowed' : 'pointer',
                            accentColor: '#2563eb',
                          }}
                        />
                        
                        <div ref={overlayRef} style={{ position: 'relative' }}>
                          <ChevronDown
                            size={16}
                            className="chevron-hover"
                            style={{
                              cursor: 'pointer',
                              color: '#6b7280',
                              transition: 'color 0.2s',
                            }}
                            onClick={() => setShowOverlay(!showOverlay)}
                          />
                          
                          {showOverlay && (
                            <div style={{
                              position: 'absolute',
                              top: '100%',
                              left: 0,
                              marginTop: '0.5rem',
                              backgroundColor: 'white',
                              border: '1px solid #e5e7eb',
                              borderRadius: '0.5rem',
                              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                              padding: '1rem',
                              zIndex: 50,
                              minWidth: '280px',
                            }}>
                              <label style={{
                                display: 'block',
                                fontSize: '0.875rem',
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '0.5rem',
                              }}>
                                Select Multiple Rows
                              </label>
                              <p style={{
                                fontSize: '0.75rem',
                                color: '#6b7280',
                                marginBottom: '0.75rem',
                              }}>
                                Enter number of rows to select across all pages
                              </p>
                              <div style={{
                                display: 'flex',
                                gap: '0.5rem',
                              }}>
                                <input
                                  type="number"
                                  value={selectCount}
                                  onChange={(e) => setSelectCount(e.target.value)}
                                  placeholder="e.g., 20"
                                  min="1"
                                  style={{
                                    flex: 1,
                                    padding: '0.5rem 0.75rem',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '0.375rem',
                                    fontSize: '0.875rem',
                                    outline: 'none',
                                  }}
                                />
                                <button
                                  onClick={handleSelectByCount}
                                  disabled={!selectCount}
                                  className="overlay-btn"
                                  style={{
                                    padding: '0.5rem 1rem',
                                    backgroundColor: '#2563eb',
                                    color: 'white',
                                    borderRadius: '0.375rem',
                                    border: 'none',
                                    cursor: selectCount ? 'pointer' : 'not-allowed',
                                    fontSize: '0.875rem',
                                    fontWeight: '500',
                                    transition: 'background-color 0.2s',
                                  }}
                                >
                                  Select
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </th>
                    
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>Title</th>
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>Place of Origin</th>
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>Artist</th>
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>Inscriptions</th>
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>Start Date</th>
                    <th style={{
                      padding: '0.75rem 1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>End Date</th>
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{
                        padding: '4rem 1rem',
                        textAlign: 'center',
                      }}>
                        <div style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}>
                          <div style={{
                            width: '2.5rem',
                            height: '2.5rem',
                            border: '3px solid #e5e7eb',
                            borderTopColor: '#2563eb',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                          }} />
                          <p style={{
                            fontSize: '0.875rem',
                            color: '#6b7280',
                          }}>Loading artworks...</p>
                        </div>
                      </td>
                    </tr>
                  ) : artworks.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{
                        padding: '4rem 1rem',
                        textAlign: 'center',
                        color: '#6b7280',
                      }}>
                        No artworks found
                      </td>
                    </tr>
                  ) : (
                    artworks.map((artwork, index) => {
                      const selected = isRowSelected(artwork.id);
                      
                      return (
                        <tr
                          key={artwork.id}
                          className="row-hover"
                          style={{
                            backgroundColor: selected ? '#eff6ff' : index % 2 === 0 ? 'white' : '#f9fafb',
                            borderTop: '1px solid #e5e7eb',
                            transition: 'background-color 0.15s',
                          }}
                        >
                          <td style={{
                            padding: '0.75rem 1rem',
                          }}>
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => handleRowSelect(artwork.id)}
                              style={{
                                width: '1rem',
                                height: '1rem',
                                cursor: 'pointer',
                                accentColor: '#2563eb',
                              }}
                            />
                          </td>
                          
                          <td style={{
                            padding: '0.75rem 1rem',
                            fontSize: '0.875rem',
                            fontWeight: '500',
                            color: '#111827',
                          }}>
                            {artwork.title || 'N/A'}
                          </td>
                          <td style={{
                            padding: '0.75rem 1rem',
                            fontSize: '0.875rem',
                            color: '#374151',
                          }}>
                            {artwork.place_of_origin || 'N/A'}
                          </td>
                          <td style={{
                            padding: '0.75rem 1rem',
                            fontSize: '0.875rem',
                            color: '#374151',
                            maxWidth: '300px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}>
                            {artwork.artist_display || 'N/A'}
                          </td>
                          <td style={{
                            padding: '0.75rem 1rem',
                            fontSize: '0.875rem',
                            color: '#374151',
                            maxWidth: '300px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}>
                            {artwork.inscriptions || 'N/A'}
                          </td>
                          <td style={{
                            padding: '0.75rem 1rem',
                            fontSize: '0.875rem',
                            color: '#374151',
                          }}>
                            {artwork.date_start || 'N/A'}
                          </td>
                          <td style={{
                            padding: '0.75rem 1rem',
                            fontSize: '0.875rem',
                            color: '#374151',
                          }}>
                            {artwork.date_end || 'N/A'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{
              padding: '1rem 1.5rem',
              backgroundColor: '#f9fafb',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}>
              <div style={{
                fontSize: '0.875rem',
                color: '#6b7280',
              }}>
                Showing <span style={{ fontWeight: '500', color: '#111827' }}>{(page - 1) * rowsPerPage + 1}</span> to{' '}
                <span style={{ fontWeight: '500', color: '#111827' }}>{Math.min(page * rowsPerPage, totalRecords)}</span> of{' '}
                <span style={{ fontWeight: '500', color: '#111827' }}>{totalRecords}</span> entries
              </div>
              
              <div style={{
                display: 'flex',
                gap: '0.5rem',
                alignItems: 'center',
              }}>
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1 || loading}
                  className="btn-hover"
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: 'white',
                    cursor: (page === 1 || loading) ? 'not allowed' : 'pointer',
                    fontSize: '0.875rem',
                    color: '#374151',
                    fontWeight: '500',
                    opacity: (page === 1 || loading) ? 0.5 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  Previous
                </button>
                
                <div style={{
                  display: 'flex',
                  gap: '0.25rem',
                }}>
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
                    let pageNum: number;
                    
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    
                    const isActive = page === pageNum;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        disabled={loading}
                        className={isActive ? 'page-btn-active' : 'btn-hover'}
                        style={{
                          padding: '0.5rem 0.75rem',
                          border: isActive ? '1px solid #2563eb' : '1px solid #d1d5db',
                          borderRadius: '0.375rem',
                          backgroundColor: isActive ? '#2563eb' : 'white',
                          color: isActive ? 'white' : '#374151',
                          cursor: loading ? 'not-allowed' : 'pointer',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          minWidth: '2.5rem',
                          opacity: loading ? 0.5 : 1,
                          transition: 'all 0.2s',
                        }}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages || loading}
                  className="btn-hover"
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: 'white',
                    cursor: (page === totalPages || loading) ? 'not-allowed' : 'pointer',
                    fontSize: '0.875rem',
                    color: '#374151',
                    fontWeight: '500',
                    opacity: (page === totalPages || loading) ? 0.5 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}