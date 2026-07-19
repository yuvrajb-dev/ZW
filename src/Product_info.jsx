import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ProductPage from './components/Product_Page';
import SEO from './components/SEO';
import { products as mockProducts } from './data/products';
import { buildProductSchema, buildBreadcrumbSchema } from './seo/routes';

const ProductInfo = () => {
    const { id } = useParams();
    const [productData, setProductData] = useState(null);

    useEffect(() => {
        // Select the product data based on the ID, fallback to 1 if not found
        const selectedProduct = mockProducts[id] || mockProducts[1];
        
        // Dynamically assign image folder for products 1-4. Default to product1 otherwise.
        const folderId = [1, 2, 3, 4].includes(Number(id)) ? id : 1;

        setProductData({
            ...selectedProduct,
            desktopVideo: `/Desktop_View_Product/Desktop_Product_${folderId}.mp4`,
            mobileVideo: `/Mobile_Res_Product/Product_Res_${folderId}.mp4`
        });
    }, [id]);

    if (!productData) return <div>Loading...</div>;

    // Product + BreadcrumbList structured data (array = one JSON-LD block).
    const structuredData = [
        buildProductSchema(productData),
        buildBreadcrumbSchema(id, productData),
    ];

    return (
        <>
            <SEO
                title={productData.title}
                description={productData.subtitle}
                url={`/product/${id}`}
                schema={structuredData}
            />
            <ProductPage
                title={productData.title}
                subtitle={productData.subtitle}
                desktopVideo={productData.desktopVideo}
                mobileVideo={productData.mobileVideo}
                overviewText={productData.overviewText}
                featuresText={productData.featuresText}
                specificationsText={productData.specificationsText}
                performanceText={productData.performanceText}
            />
        </>
    );
};

export default ProductInfo;
