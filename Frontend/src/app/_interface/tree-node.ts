export interface TreeNode {
    name: string;
    showChildren: boolean;
    items?: TreeNode[];
}

export interface AccountTreeNode {
    account_name: string;
    account_no:string;
    level:Number;
    category_type:Number;
    showChildren: boolean;
    parent_id:BigInt;
    children?: AccountTreeNode[];
}