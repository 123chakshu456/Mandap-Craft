import { Download } from 'lucide-react';
import type { FlatSubsectionItem } from '../../../constants/categories';

export interface CategoryMegaMenuProps {
  subsections: FlatSubsectionItem[];
  selectedSubcategory: string;
  onSelectSubsection: (subId: string) => void;
  onOpenDownloadCatalogue?: (catId?: string) => void;
}

export default function CategoryMegaMenu({
  subsections,
  selectedSubcategory,
  onSelectSubsection,
  onOpenDownloadCatalogue,
}: CategoryMegaMenuProps) {
  return (
    <nav className="category-navbar flat-subsection-navbar" aria-label="Product collections">
      <div className="category-navbar-container">
        <ul className="category-nav-list">
          {/* All Collections Link */}
          <li className="category-nav-item">
            <button
              type="button"
              onClick={() => onSelectSubsection('all')}
              className={`category-nav-link ${selectedSubcategory === 'all' ? 'active' : ''}`}
            >
              <span className="cat-icon">✨</span>
              <span className="cat-label">All Collections</span>
            </button>
          </li>

          {/* Flat Active Sub-Section Tabs */}
          {subsections.map((sub) => {
            const isSelected = selectedSubcategory === sub.id;

            return (
              <li key={sub.id} className="category-nav-item">
                <button
                  type="button"
                  onClick={() => onSelectSubsection(sub.id)}
                  className={`category-nav-link ${isSelected ? 'active' : ''}`}
                  aria-pressed={isSelected}
                >
                  <span className="cat-icon">{sub.icon}</span>
                  <span className="cat-label">{sub.title}</span>
                  {sub.productCount > 0 && (
                    <span className="tab-count">{sub.productCount}</span>
                  )}
                </button>
              </li>
            );
          })}

          {/* Download Catalogue Nav Button */}
          {onOpenDownloadCatalogue && (
            <li className="category-nav-item download-nav-item">
              <button
                type="button"
                onClick={() => onOpenDownloadCatalogue('all')}
                className="category-nav-link download-brochure-nav-btn"
                title="Download Category Specification Catalogue (PDF)"
              >
                <Download className="cat-icon" size={14} />
                <span className="cat-label">Download Catalogue</span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
}
